import { describe, expect, it } from "vitest";
import { products } from "@/data/products";
import {
  MAX_QUANTITY,
  buildSessionParams,
  parseCheckoutRequest,
} from "@/lib/checkout";

const valid = { slug: products[0].slug, quantity: 2 };

describe("parseCheckoutRequest", () => {
  it("accepts a valid request", () => {
    const result = parseCheckoutRequest(valid);
    expect(result).toEqual({ ok: true, product: products[0], quantity: 2 });
  });

  it.each([null, undefined, "text", 42, []])("rejects non-object body %p", (body) => {
    expect(parseCheckoutRequest(body).ok).toBe(false);
  });

  it("rejects a missing slug", () => {
    expect(parseCheckoutRequest({ quantity: 1 }).ok).toBe(false);
  });

  it("rejects an unknown slug", () => {
    const result = parseCheckoutRequest({ slug: "no-existe", quantity: 1 });
    expect(result).toEqual({ ok: false, error: "Producto no encontrado" });
  });

  it.each([0, -1, 1.5, "2", NaN, undefined, MAX_QUANTITY + 1])(
    "rejects invalid quantity %p",
    (quantity) => {
      const result = parseCheckoutRequest({ slug: valid.slug, quantity });
      expect(result).toEqual({ ok: false, error: "Cantidad no válida" });
    },
  );

  it("accepts the maximum quantity", () => {
    expect(
      parseCheckoutRequest({ slug: valid.slug, quantity: MAX_QUANTITY }).ok,
    ).toBe(true);
  });
});

describe("buildSessionParams", () => {
  it("builds a Stripe Checkout session in EUR with server-side price", () => {
    const product = products[0];
    const params = buildSessionParams(product, 3, "http://localhost:3000");

    expect(params.mode).toBe("payment");
    expect(params.locale).toBe("es");
    expect(params.line_items).toEqual([
      {
        price_data: {
          currency: "eur",
          product_data: { name: product.name, description: product.description },
          unit_amount: product.priceCents,
        },
        quantity: 3,
      },
    ]);
    expect(params.success_url).toBe("http://localhost:3000/gracias");
    expect(params.cancel_url).toBe("http://localhost:3000/cancelado");
  });
});
