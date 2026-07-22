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
import { getAjustes, getEstucheContenido, getProductos } from "@/lib/content";

const CHECKOUT_FAILED_ERROR =
  "No se ha podido iniciar el pago. Inténtalo de nuevo.";

export async function POST(req: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Petición no válida" }, { status: 400 });
  }

  // APP_URL wins in deployed environments; the Origin header is a dev
  // convenience only (attacker-controllable on a public endpoint).
  const origin =
    process.env.APP_URL ??
    req.headers.get("origin") ??
    "http://localhost:3000";

  const [productos, estuche, ajustes] = await Promise.all([
    getProductos(),
    getEstucheContenido(),
    getAjustes(),
  ]);
  const catalog: CatalogProduct[] = productos.map((p) => ({
    slug: p.slug,
    name: p.nombre,
    description: p.descripcion,
    priceCents: p.priceCents,
    disponible: p.disponible,
  }));
  const estuchePriceCents = estuche.precioCents ?? 0;

  // `envioCents`/`gratisDesdeCents` are typed as nullable by the Keystatic
  // reader (no `isRequired` validation on the integer fields), but a content
  // integrity test (`content.test.ts`) guarantees both are set and positive
  // in the actual "ajustes" singleton. Rather than silently substituting a
  // hardcoded fallback (as `estuche.precioCents ?? 0` above does, which
  // would make the estuche free if misconfigured), treat a null here as a
  // genuine misconfiguration and fail loudly with a 500, matching the
  // explicit-failure style already used below for a missing Stripe key.
  if (ajustes.envioCents == null || ajustes.gratisDesdeCents == null) {
    console.error("Ajustes de envío no configurados (envioCents/gratisDesdeCents)");
    return Response.json({ error: CHECKOUT_FAILED_ERROR }, { status: 500 });
  }
  const envio = {
    envioCents: ajustes.envioCents,
    gratisDesdeCents: ajustes.gratisDesdeCents,
  };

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
    sessionParams = buildLinesSessionParams(parsed.lineItems, origin, envio);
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
      envio,
    );
  } else {
    const parsed = parseCheckoutRequest(body, catalog);
    if (!parsed.ok) {
      return Response.json({ error: parsed.error }, { status: 400 });
    }
    sessionParams = buildSessionParams(parsed.product, parsed.quantity, origin, envio);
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
