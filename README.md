# Lucena — galletas artesanas (prototype)

Prototype shop for handmade artisan cookies: Next.js + TypeScript +
Tailwind CSS, with Stripe Checkout in test mode. All brand content is
placeholder until real photography and copy exist.

## Setup

1. `npm install`
2. Copy `.env.example` to `.env.local` and set your Stripe TEST secret key
   (`sk_test_…` from dashboard.stripe.com → test mode → Developers → API keys).
3. `npm run dev` → http://localhost:3000

## Try the purchase flow

Pick a cookie, click **Comprar**, and pay with Stripe's test card
`4242 4242 4242 4242` (any future expiry, any CVC, any name). You'll be
redirected to `/gracias`. No real money moves in test mode.

## Commands

- `npm run dev` — development server
- `npm test` — unit tests (Vitest)
- `npm run build` — production build

## Editing the catalog

Products live in `src/data/products.ts`; images in `public/galletas/`.

## Before deploying (deliberately not done yet)

- Replace the `Origin`-header trust in `src/app/api/checkout/route.ts`
  with an `APP_URL` env var (see final review note).
- Swap placeholder images and copy for real content.
- Las páginas legales son borradores — revisión profesional obligatoria antes de vender.
- Switch to live Stripe keys only when the above is done.
