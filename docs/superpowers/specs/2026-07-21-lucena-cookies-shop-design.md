# Lucena — Handmade Cookies Shop Prototype: Design

**Date:** 2026-07-21
**Status:** Approved by user (conversation), pending spec review

## Goal

A Spanish-language website prototype that showcases and sells handmade artisan
cookies positioned as a top premium product ("las mejores galletas del mundo,
hechas a mano"). The prototype must demonstrate the full buying experience end
to end using Stripe Checkout in test mode. All brand content is placeholder
and will be replaced with real content later.

## Tech stack

| Concern | Choice | Why |
|---|---|---|
| Framework | Next.js (App Router) | Industry standard, best documentation, Stripe's own tutorials target it, deploys free to Vercel later |
| Language | TypeScript | User request; Next.js default |
| Styling | Tailwind CSS | Fast iteration, standard with Next.js |
| Payments | Stripe Checkout (hosted page) | Stripe builds and hosts the secure payment page; test mode for the prototype |
| Data | Single TypeScript product catalog file | No database on purpose — nothing to administer in a prototype |

## Site language

All user-facing content is in Spanish. Code, comments, and docs are in English.

## Pages and routes

| Route | Purpose |
|---|---|
| `/` | Inicio: hero, "nuestra historia" section, product collection grid |
| `/galletas/[slug]` | Product detail: photo, description, price, quantity selector, "Comprar" button |
| `/gracias` | Success page Stripe redirects to after a completed payment |
| `/cancelado` | Page Stripe redirects to when the customer abandons checkout |
| `POST /api/checkout` | Server route that creates a Stripe Checkout Session and returns its URL |

## Data model

One file, `src/data/products.ts`, exporting a typed array:

```ts
type Product = {
  slug: string;        // URL identifier, e.g. "almendra-y-miel"
  name: string;        // Spanish display name
  description: string; // Spanish long description
  priceCents: number;  // EUR price in cents
  image: string;       // path under /public
};
```

Approximately 6 invented varieties (e.g. almendra y miel, chocolate 70%,
naranja confitada, …). Editing this file is how the catalog is updated.

## Checkout flow

1. Customer picks a quantity on a product page and clicks **Comprar**.
2. The browser POSTs `{ slug, quantity }` to `/api/checkout`.
3. The server route looks the product up in the catalog (price is trusted
   server-side only — the client never sends a price), creates a Stripe
   Checkout Session with `mode: "payment"`, currency EUR, and
   success/cancel URLs pointing at `/gracias` and `/cancelado`.
4. The browser redirects to the returned Stripe-hosted URL.
5. Stripe redirects back to `/gracias` or `/cancelado`.

Keys live in `.env.local` (git-ignored): `STRIPE_SECRET_KEY` (test key).
No webhooks in the prototype — fulfillment is out of scope.

## Error handling

- `/api/checkout` validates slug and quantity; unknown slug or invalid
  quantity returns 400 with a JSON error.
- If session creation fails, the product page shows a simple Spanish error
  message ("No se ha podido iniciar el pago. Inténtalo de nuevo.").

## Design direction

Elegant and minimalist (user's choice), executed per the frontend-design
skill at implementation time:

- Generous white space; quiet near-neutral palette with one warm accent.
- Refined serif display typography; product imagery as the star.
- Register: luxury patisserie, not rustic market stall.
- Placeholder images until real photography exists.

## Testing

- Unit tests for the checkout route logic (slug/quantity validation, session
  parameters) with the Stripe client mocked.
- Everything else is verified by running the app and walking the purchase
  flow with Stripe test cards.

## Out of scope (deliberate)

- Multi-item cart (each purchase is one product; quantity is supported)
- User accounts, stock tracking, order fulfillment/webhooks
- Real (live-mode) payments
- Deployment (the prototype runs locally; Vercel later)
- Additional languages
