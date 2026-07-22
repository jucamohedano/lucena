export const MAX_QUANTITY = 10;
export const ESTUCHE_SIZE = 12;

export type CatalogProduct = {
  slug: string;
  name: string;
  description: string;
  priceCents: number;
  disponible: boolean;
};

export type ParseResult =
  | { ok: true; product: CatalogProduct; quantity: number }
  | { ok: false; error: string };

export type Envio = { envioCents: number; gratisDesdeCents: number };

/**
 * Shared shipping/pickup fields for every Stripe Checkout Session builder:
 * a Spain-only address collector, phone number collection, and the two
 * shipping options (paid home delivery, waived once the goods total meets
 * the free-shipping threshold, or free pickup at the workshop).
 */
function envioSessionParams(goodsTotalCents: number, envio: Envio) {
  return {
    shipping_address_collection: { allowed_countries: ["ES" as const] },
    phone_number_collection: { enabled: true },
    shipping_options: [
      {
        shipping_rate_data: {
          display_name: "Envío a domicilio",
          type: "fixed_amount" as const,
          fixed_amount: {
            amount:
              goodsTotalCents >= envio.gratisDesdeCents ? 0 : envio.envioCents,
            currency: "eur",
          },
        },
      },
      {
        shipping_rate_data: {
          display_name: "Recogida en el obrador",
          type: "fixed_amount" as const,
          fixed_amount: { amount: 0, currency: "eur" },
        },
      },
    ],
  };
}

export function parseCheckoutRequest(
  body: unknown,
  catalog: CatalogProduct[],
): ParseResult {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { ok: false, error: "Petición no válida" };
  }
  const { slug, quantity } = body as Record<string, unknown>;

  const product = catalog.find((p) => p.slug === slug);
  if (!product) {
    return { ok: false, error: "Producto no encontrado" };
  }
  if (!product.disponible) {
    return { ok: false, error: "Producto no disponible" };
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
  product: CatalogProduct,
  quantity: number,
  origin: string,
  envio: Envio,
) {
  const goodsTotal = product.priceCents * quantity;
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
    ...envioSessionParams(goodsTotal, envio),
  };
}

export type EstucheSelection = { product: CatalogProduct; count: number };

export type EstucheParseResult =
  | { ok: true; selections: EstucheSelection[] }
  | { ok: false; error: string };

export function parseEstucheRequest(
  body: unknown,
  catalog: CatalogProduct[],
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
    if (!product.disponible) {
      return { ok: false, error: "Producto no disponible" };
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
  estuchePriceCents: number,
  envio: Envio,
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
          unit_amount: estuchePriceCents,
        },
        quantity: 1,
      },
    ],
    success_url: `${origin}/gracias`,
    cancel_url: `${origin}/cancelado`,
    ...envioSessionParams(estuchePriceCents, envio),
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
  catalog: CatalogProduct[],
  estuchePriceCents: number,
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
      // Only the line item is used here — shipping is computed once, over
      // the whole basket, by buildLinesSessionParams. This placeholder
      // envio is discarded along with the rest of the built session params.
      lineItems.push(
        buildEstucheSessionParams(parsed.selections, "unused", estuchePriceCents, {
          envioCents: 0,
          gratisDesdeCents: 0,
        }).line_items[0],
      );
    } else {
      return { ok: false, error: "Cesta no válida" };
    }
  }
  return { ok: true, lineItems };
}

export function buildLinesSessionParams(
  lineItems: LineItem[],
  origin: string,
  envio: Envio,
) {
  const goodsTotal = lineItems.reduce(
    (sum, item) => sum + item.price_data.unit_amount * item.quantity,
    0,
  );
  return {
    mode: "payment" as const,
    locale: "es" as const,
    line_items: lineItems,
    success_url: `${origin}/gracias`,
    cancel_url: `${origin}/cancelado`,
    ...envioSessionParams(goodsTotal, envio),
  };
}
