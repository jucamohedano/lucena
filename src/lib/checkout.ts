import { ESTUCHE_PRICE_CENTS, ESTUCHE_SIZE, type Product, products } from "@/data/products";

export const MAX_QUANTITY = 10;

export type ParseResult =
  | { ok: true; product: Product; quantity: number }
  | { ok: false; error: string };

export function parseCheckoutRequest(
  body: unknown,
  catalog: Product[] = products,
): ParseResult {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { ok: false, error: "Petición no válida" };
  }
  const { slug, quantity } = body as Record<string, unknown>;

  const product = catalog.find((p) => p.slug === slug);
  if (!product) {
    return { ok: false, error: "Producto no encontrado" };
  }

  if (
    typeof quantity !== "number" ||
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    quantity > MAX_QUANTITY
  ) {
    return { ok: false, error: "Cantidad no válida" };
  }

  return { ok: true, product, quantity };
}

export function buildSessionParams(
  product: Product,
  quantity: number,
  origin: string,
) {
  return {
    mode: "payment" as const,
    locale: "es" as const,
    line_items: [
      {
        price_data: {
          currency: "eur",
          product_data: {
            name: product.name,
            description: product.description,
          },
          unit_amount: product.priceCents,
        },
        quantity,
      },
    ],
    success_url: `${origin}/gracias`,
    cancel_url: `${origin}/cancelado`,
  };
}

export type EstucheSelection = { product: Product; count: number };

export type EstucheParseResult =
  | { ok: true; selections: EstucheSelection[] }
  | { ok: false; error: string };

export function parseEstucheRequest(
  body: unknown,
  catalog: Product[] = products,
): EstucheParseResult {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { ok: false, error: "Petición no válida" };
  }
  const { estuche } = body as Record<string, unknown>;
  if (typeof estuche !== "object" || estuche === null || Array.isArray(estuche)) {
    return { ok: false, error: "Estuche no válido" };
  }

  const selections: EstucheSelection[] = [];
  let total = 0;
  for (const [slug, count] of Object.entries(estuche)) {
    const product = catalog.find((p) => p.slug === slug);
    if (!product) {
      return { ok: false, error: "Estuche no válido" };
    }
    if (typeof count !== "number" || !Number.isInteger(count) || count < 1) {
      return { ok: false, error: "Estuche no válido" };
    }
    selections.push({ product, count });
    total += count;
  }
  if (total !== ESTUCHE_SIZE) {
    return { ok: false, error: "Estuche no válido" };
  }
  return { ok: true, selections };
}

export function buildEstucheSessionParams(
  selections: EstucheSelection[],
  origin: string,
) {
  const mix = selections.map((s) => `${s.count}× ${s.product.name}`).join(", ");
  return {
    mode: "payment" as const,
    locale: "es" as const,
    line_items: [
      {
        price_data: {
          currency: "eur",
          product_data: {
            name: `Estuche personalizado (${ESTUCHE_SIZE} galletas)`,
            description: mix,
          },
          unit_amount: ESTUCHE_PRICE_CENTS,
        },
        quantity: 1,
      },
    ],
    success_url: `${origin}/gracias`,
    cancel_url: `${origin}/cancelado`,
  };
}

export const MAX_LINES = 20;

type LineItem = {
  price_data: {
    currency: string;
    product_data: { name: string; description: string };
    unit_amount: number;
  };
  quantity: number;
};

export type LinesParseResult =
  | { ok: true; lineItems: LineItem[] }
  | { ok: false; error: string };

export function parseLinesRequest(
  body: unknown,
  catalog: Product[] = products,
): LinesParseResult {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { ok: false, error: "Cesta no válida" };
  }
  const { lines } = body as Record<string, unknown>;
  if (!Array.isArray(lines) || lines.length < 1 || lines.length > MAX_LINES) {
    return { ok: false, error: "Cesta no válida" };
  }

  const lineItems: LineItem[] = [];
  for (const raw of lines) {
    if (typeof raw !== "object" || raw === null) {
      return { ok: false, error: "Cesta no válida" };
    }
    const line = raw as Record<string, unknown>;
    if (line.kind === "producto") {
      const parsed = parseCheckoutRequest(
        { slug: line.slug, quantity: line.quantity },
        catalog,
      );
      if (!parsed.ok) return parsed;
      lineItems.push({
        price_data: {
          currency: "eur",
          product_data: {
            name: parsed.product.name,
            description: parsed.product.description,
          },
          unit_amount: parsed.product.priceCents,
        },
        quantity: parsed.quantity,
      });
    } else if (line.kind === "estuche") {
      const parsed = parseEstucheRequest({ estuche: line.mix }, catalog);
      if (!parsed.ok) return parsed;
      lineItems.push(
        buildEstucheSessionParams(parsed.selections, "unused").line_items[0],
      );
    } else {
      return { ok: false, error: "Cesta no válida" };
    }
  }
  return { ok: true, lineItems };
}

export function buildLinesSessionParams(lineItems: LineItem[], origin: string) {
  return {
    mode: "payment" as const,
    locale: "es" as const,
    line_items: lineItems,
    success_url: `${origin}/gracias`,
    cancel_url: `${origin}/cancelado`,
  };
}
