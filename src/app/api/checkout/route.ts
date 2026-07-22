import Stripe from "stripe";
import {
  buildEstucheSessionParams,
  buildSessionParams,
  parseCheckoutRequest,
  parseEstucheRequest,
  buildLinesSessionParams,
  parseLinesRequest,
  type CatalogProduct,
} from "@/lib/checkout";
import { getEstucheContenido, getProductos } from "@/lib/content";

const CHECKOUT_FAILED_ERROR =
  "No se ha podido iniciar el pago. Inténtalo de nuevo.";

export async function POST(req: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Petición no válida" }, { status: 400 });
  }

  const origin = req.headers.get("origin") ?? "http://localhost:3000";

  const [productos, estuche] = await Promise.all([
    getProductos(),
    getEstucheContenido(),
  ]);
  const catalog: CatalogProduct[] = productos.map((p) => ({
    slug: p.slug,
    name: p.nombre,
    description: p.descripcion,
    priceCents: p.priceCents,
  }));
  const estuchePriceCents = estuche.precioCents ?? 0;

  let sessionParams;
  if (
    typeof body === "object" &&
    body !== null &&
    !Array.isArray(body) &&
    "lines" in body
  ) {
    const parsed = parseLinesRequest(body, catalog, estuchePriceCents);
    if (!parsed.ok) {
      return Response.json({ error: parsed.error }, { status: 400 });
    }
    sessionParams = buildLinesSessionParams(parsed.lineItems, origin);
  } else if (
    typeof body === "object" &&
    body !== null &&
    !Array.isArray(body) &&
    "estuche" in body
  ) {
    const parsed = parseEstucheRequest(body, catalog);
    if (!parsed.ok) {
      return Response.json({ error: parsed.error }, { status: 400 });
    }
    sessionParams = buildEstucheSessionParams(
      parsed.selections,
      origin,
      estuchePriceCents,
    );
  } else {
    const parsed = parseCheckoutRequest(body, catalog);
    if (!parsed.ok) {
      return Response.json({ error: parsed.error }, { status: 400 });
    }
    sessionParams = buildSessionParams(parsed.product, parsed.quantity, origin);
  }

  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    console.error("STRIPE_SECRET_KEY is not set");
    return Response.json({ error: CHECKOUT_FAILED_ERROR }, { status: 500 });
  }

  try {
    const stripe = new Stripe(key);
    const session = await stripe.checkout.sessions.create(sessionParams);
    return Response.json({ url: session.url });
  } catch (error) {
    console.error("Stripe checkout session creation failed", error);
    return Response.json({ error: CHECKOUT_FAILED_ERROR }, { status: 500 });
  }
}
