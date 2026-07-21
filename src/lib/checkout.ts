import { type Product, products } from "@/data/products";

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
