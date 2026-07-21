import Stripe from "stripe";
import { buildSessionParams, parseCheckoutRequest } from "@/lib/checkout";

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

  const origin = req.headers.get("origin") ?? "http://localhost:3000";
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string);

  try {
    const session = await stripe.checkout.sessions.create(
      buildSessionParams(parsed.product, parsed.quantity, origin),
    );
    return Response.json({ url: session.url });
  } catch {
    return Response.json(
      { error: "No se ha podido iniciar el pago. Inténtalo de nuevo." },
      { status: 500 },
    );
  }
}
