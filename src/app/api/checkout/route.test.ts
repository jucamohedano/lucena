import { beforeEach, describe, expect, it, vi } from "vitest";
import { getEstucheContenido, getProductos } from "@/lib/content";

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
      }),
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
      expect.objectContaining({ line_items: [expect.objectContaining({ quantity: 2 })] }),
    );
  });

  it("returns 400 for an empty lines body", async () => {
    const res = await POST(request({ lines: [] }));
    expect(res.status).toBe(400);
    expect(createSession).not.toHaveBeenCalled();
  });
});
