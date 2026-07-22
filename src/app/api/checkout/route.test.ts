import { beforeEach, describe, expect, it, vi } from "vitest";
import { getAjustes, getEstucheContenido, getProductos } from "@/lib/content";

const createSession = vi.fn();

vi.mock("stripe", () => ({
  default: class MockStripe {
    checkout = { sessions: { create: createSession } };
  },
}));

import { POST } from "@/app/api/checkout/route";

function request(body: unknown): Request {
  return new Request("http://localhost:3000/api/checkout", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "http://localhost:3000",
    },
    body: JSON.stringify(body),
  });
}

describe("POST /api/checkout", () => {
  beforeEach(() => {
    createSession.mockReset();
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_dummy");
  });

  it("returns the session URL for a valid request", async () => {
    createSession.mockResolvedValue({ url: "https://checkout.stripe.com/c/test" });
    const productos = await getProductos();

    const res = await POST(request({ slug: productos[0].slug, quantity: 2 }));

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ url: "https://checkout.stripe.com/c/test" });
    expect(createSession).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: "payment",
        success_url: "http://localhost:3000/gracias",
      }),
    );
  });

  it("threads envío settings from getAjustes() into the shipping options", async () => {
    createSession.mockResolvedValue({ url: "https://checkout.stripe.com/c/test" });
    const [productos, ajustes] = await Promise.all([getProductos(), getAjustes()]);

    // quantity 2 keeps the goods total below the real gratisDesdeCents
    // threshold, so envío should be charged at the configured envioCents.
    const res = await POST(request({ slug: productos[0].slug, quantity: 2 }));

    expect(res.status).toBe(200);
    expect(createSession).toHaveBeenCalledWith(
      expect.objectContaining({
        shipping_address_collection: { allowed_countries: ["ES"] },
        phone_number_collection: { enabled: true },
        shipping_options: [
          expect.objectContaining({
            shipping_rate_data: expect.objectContaining({
              display_name: "Envío a domicilio",
              fixed_amount: { amount: ajustes.envioCents, currency: "eur" },
            }),
          }),
          expect.objectContaining({
            shipping_rate_data: expect.objectContaining({
              display_name: "Recogida en el obrador",
              fixed_amount: { amount: 0, currency: "eur" },
            }),
          }),
        ],
      }),
    );
  });

  it("waives envío once the goods total reaches the free-shipping threshold", async () => {
    createSession.mockResolvedValue({ url: "https://checkout.stripe.com/c/test" });
    const [productos, ajustes] = await Promise.all([getProductos(), getAjustes()]);
    const gratisDesdeCents = ajustes.gratisDesdeCents as number;
    const quantity = Math.ceil(gratisDesdeCents / productos[0].priceCents);

    const res = await POST(request({ slug: productos[0].slug, quantity }));

    expect(res.status).toBe(200);
    expect(createSession).toHaveBeenCalledWith(
      expect.objectContaining({
        shipping_options: [
          expect.objectContaining({
            shipping_rate_data: expect.objectContaining({
              fixed_amount: { amount: 0, currency: "eur" },
            }),
          }),
          expect.anything(),
        ],
      }),
    );
  });

  it("returns 400 for an unknown product", async () => {
    const res = await POST(request({ slug: "no-existe", quantity: 1 }));
    expect(res.status).toBe(400);
    expect(createSession).not.toHaveBeenCalled();
  });

  it("returns 400 for a body that is not JSON", async () => {
    const res = await POST(
      new Request("http://localhost:3000/api/checkout", {
        method: "POST",
        body: "not json",
      }),
    );
    expect(res.status).toBe(400);
  });

  it("returns 500 when Stripe fails", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    createSession.mockRejectedValue(new Error("stripe down"));
    const productos = await getProductos();
    const res = await POST(request({ slug: productos[0].slug, quantity: 1 }));
    expect(res.status).toBe(500);
    expect((await res.json()).error).toBeTruthy();
    expect(errorSpy).toHaveBeenCalled();
    errorSpy.mockRestore();
  });

  it("returns 500 when the Stripe key is not configured", async () => {
    vi.stubEnv("STRIPE_SECRET_KEY", "");
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const productos = await getProductos();
    const res = await POST(request({ slug: productos[0].slug, quantity: 1 }));
    expect(res.status).toBe(500);
    expect(createSession).not.toHaveBeenCalled();
    expect(errorSpy).toHaveBeenCalled();
    errorSpy.mockRestore();
  });

  it("returns the session URL for a valid estuche", async () => {
    createSession.mockResolvedValue({ url: "https://checkout.stripe.com/c/estuche" });
    const [productos, estuche] = await Promise.all([
      getProductos(),
      getEstucheContenido(),
    ]);

    const res = await POST(request({ estuche: { [productos[0].slug]: 12 } }));

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ url: "https://checkout.stripe.com/c/estuche" });
    expect(createSession).toHaveBeenCalledWith(
      expect.objectContaining({
        line_items: [
          expect.objectContaining({
            price_data: expect.objectContaining({ unit_amount: estuche.precioCents }),
            quantity: 1,
          }),
        ],
        shipping_address_collection: { allowed_countries: ["ES"] },
        phone_number_collection: { enabled: true },
      }),
    );
    const params = createSession.mock.calls[0][0];
    expect(params.shipping_options).toHaveLength(2);
    expect(params.shipping_options[1].shipping_rate_data.display_name).toBe(
      "Recogida en el obrador",
    );
  });

  it("returns 400 for an estuche that does not sum to 12", async () => {
    const productos = await getProductos();
    const res = await POST(request({ estuche: { [productos[0].slug]: 5 } }));
    expect(res.status).toBe(400);
    expect(createSession).not.toHaveBeenCalled();
  });

  it("returns the session URL for a valid lines body", async () => {
    createSession.mockResolvedValue({ url: "https://checkout.stripe.com/c/lines" });
    const productos = await getProductos();
    const res = await POST(
      request({ lines: [{ kind: "producto", slug: productos[0].slug, quantity: 2 }] }),
    );
    expect(res.status).toBe(200);
    expect(createSession).toHaveBeenCalledWith(
      expect.objectContaining({
        line_items: [expect.objectContaining({ quantity: 2 })],
        shipping_address_collection: { allowed_countries: ["ES"] },
        phone_number_collection: { enabled: true },
      }),
    );
    const params = createSession.mock.calls[0][0];
    expect(params.shipping_options).toHaveLength(2);
  });

  it("returns 400 for an empty lines body", async () => {
    const res = await POST(request({ lines: [] }));
    expect(res.status).toBe(400);
    expect(createSession).not.toHaveBeenCalled();
  });
});
