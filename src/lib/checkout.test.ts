import { describe, expect, it } from "vitest";
import { ESTUCHE_PRICE_CENTS, ESTUCHE_SIZE, products } from "@/data/products";
import {
  MAX_QUANTITY,
  MAX_LINES,
  buildEstucheSessionParams,
  buildSessionParams,
  buildLinesSessionParams,
  parseCheckoutRequest,
  parseEstucheRequest,
  parseLinesRequest,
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

describe("parseEstucheRequest", () => {
  const slugA = products[0].slug;
  const slugB = products[1].slug;

  it("accepts a valid mix summing to the estuche size", () => {
    const result = parseEstucheRequest({ estuche: { [slugA]: 4, [slugB]: 8 } });
    expect(result).toEqual({
      ok: true,
      selections: [
        { product: products[0], count: 4 },
        { product: products[1], count: 8 },
      ],
    });
  });

  it("accepts a single-variety estuche", () => {
    expect(parseEstucheRequest({ estuche: { [slugA]: ESTUCHE_SIZE } }).ok).toBe(true);
  });

  it.each([null, "x", 42, [], { estuche: null }, { estuche: [] }, { estuche: "x" }])(
    "rejects malformed body %p",
    (body) => {
      expect(parseEstucheRequest(body).ok).toBe(false);
    },
  );

  it("distinguishes the non-object error from the estuche error", () => {
    expect(parseEstucheRequest(null)).toEqual({
      ok: false,
      error: "Petición no válida",
    });
    expect(parseEstucheRequest({ estuche: null })).toEqual({
      ok: false,
      error: "Estuche no válido",
    });
  });

  it("rejects an unknown slug", () => {
    const result = parseEstucheRequest({ estuche: { "no-existe": 12 } });
    expect(result).toEqual({ ok: false, error: "Estuche no válido" });
  });

  it.each([0, -1, 1.5, "4", NaN])("rejects invalid count %p", (count) => {
    const result = parseEstucheRequest({ estuche: { [slugA]: count } });
    expect(result).toEqual({ ok: false, error: "Estuche no válido" });
  });

  it.each([11, 13, 1])("rejects totals of %p (must be exactly 12)", (n) => {
    const result = parseEstucheRequest({ estuche: { [slugA]: n } });
    expect(result).toEqual({ ok: false, error: "Estuche no válido" });
  });

  it("rejects an empty estuche", () => {
    expect(parseEstucheRequest({ estuche: {} })).toEqual({
      ok: false,
      error: "Estuche no válido",
    });
  });
});

describe("buildEstucheSessionParams", () => {
  it("builds one fixed-price line item describing the mix", () => {
    const selections = [
      { product: products[4], count: 4 },
      { product: products[1], count: 8 },
    ];
    const params = buildEstucheSessionParams(selections, "http://localhost:3000");

    expect(params.mode).toBe("payment");
    expect(params.locale).toBe("es");
    expect(params.line_items).toEqual([
      {
        price_data: {
          currency: "eur",
          product_data: {
            name: `Estuche personalizado (${ESTUCHE_SIZE} galletas)`,
            description: `4× ${products[4].name}, 8× ${products[1].name}`,
          },
          unit_amount: ESTUCHE_PRICE_CENTS,
        },
        quantity: 1,
      },
    ]);
    expect(params.success_url).toBe("http://localhost:3000/gracias");
    expect(params.cancel_url).toBe("http://localhost:3000/cancelado");
  });
});

describe("parseLinesRequest", () => {
  const productLine = { kind: "producto", slug: products[0].slug, quantity: 2 };
  const estucheLine = { kind: "estuche", mix: { [products[1].slug]: 12 } };

  it("accepts a mixed basket and produces one line item per line", () => {
    const result = parseLinesRequest({ lines: [productLine, estucheLine] });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.lineItems).toHaveLength(2);
      expect(result.lineItems[0].price_data.unit_amount).toBe(
        products[0].priceCents,
      );
      expect(result.lineItems[0].quantity).toBe(2);
      expect(result.lineItems[1].price_data.unit_amount).toBe(
        ESTUCHE_PRICE_CENTS,
      );
    }
  });

  it.each([
    null,
    {},
    { lines: "x" },
    { lines: [] },
    { lines: [{ kind: "otro" }] },
  ])("rejects structural failure %p with Cesta no válida", (body) => {
    const result = parseLinesRequest(body);
    expect(result).toEqual({ ok: false, error: "Cesta no válida" });
  });

  it("rejects more than MAX_LINES lines", () => {
    const lines = Array.from({ length: MAX_LINES + 1 }, () => productLine);
    expect(parseLinesRequest({ lines })).toEqual({
      ok: false,
      error: "Cesta no válida",
    });
  });

  it("propagates per-line validation errors", () => {
    expect(
      parseLinesRequest({ lines: [{ kind: "producto", slug: "no-existe", quantity: 1 }] }),
    ).toEqual({ ok: false, error: "Producto no encontrado" });
    expect(
      parseLinesRequest({ lines: [{ kind: "estuche", mix: { [products[0].slug]: 5 } }] }),
    ).toEqual({ ok: false, error: "Estuche no válido" });
  });
});

describe("buildLinesSessionParams", () => {
  it("builds a session with all line items and standard fields", () => {
    const parsed = parseLinesRequest({
      lines: [
        { kind: "producto", slug: products[0].slug, quantity: 1 },
        { kind: "estuche", mix: { [products[1].slug]: 12 } },
      ],
    });
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      const params = buildLinesSessionParams(parsed.lineItems, "http://localhost:3000");
      expect(params.mode).toBe("payment");
      expect(params.locale).toBe("es");
      expect(params.line_items).toHaveLength(2);
      expect(params.success_url).toBe("http://localhost:3000/gracias");
      expect(params.cancel_url).toBe("http://localhost:3000/cancelado");
    }
  });
});
