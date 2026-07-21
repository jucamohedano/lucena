import Stripe from "stripe";
import { buildSessionParams, parseCheckoutRequest } from "@/lib/checkout";

const CHECKOUT_FAILED_ERROR =
  "No se ha podido iniciar el pago. Inténtalo de nuevo.";

export async function POST(req: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Petición no válida" }, { status: 400 });
  }

  const parsed = parseCheckoutRequest(body);
  if (!parsed.ok) {
    return Response.json({ error: parsed.error }, { status: 400 });
  }

  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    console.error("STRIPE_SECRET_KEY is not set");
    return Response.json({ error: CHECKOUT_FAILED_ERROR }, { status: 500 });
  }

  const origin = req.headers.get("origin") ?? "http://localhost:3000";

  try {
    const stripe = new Stripe(key);
    const session = await stripe.checkout.sessions.create(
      buildSessionParams(parsed.product, parsed.quantity, origin),
    );
    return Response.json({ url: session.url });
  } catch (error) {
    console.error("Stripe checkout session creation failed", error);
    return Response.json({ error: CHECKOUT_FAILED_ERROR }, { status: 500 });
  }
}
