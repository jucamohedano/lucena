# Lucena — Shopping Basket & Burdeos Palette: Design

**Date:** 2026-07-22
**Status:** Approved by user (conversation), pending spec review
**Builds on:** `2026-07-21-visual-elevation-design.md` (merged)

## Goal

Add a basket-first purchase flow (accumulate items across pages, always
visible in the header, checkout for everything at once) and shift the
interface palette from laurel green to warm burdeos red. A follow-up cycle
(content platform: categories, non-engineer editing, flexible pages) is
already agreed — this design must not block it.

## Palette shift

New token `burdeos` `#6f2434` (deep wine red). It takes over every UI role
`laurel` holds today: tasting-note chips, estuche band, footer, CTA hovers,
selected/accent states, share-card divider. The `--color-laurel` token is
removed from `globals.css`; greens survive only inside the illustration
SVGs (rosemary, pistachio — literal ingredient colors, untouched).

Contrast requirements (hard): `porcelain` text on `burdeos` ≥ 4.5:1 and
`burdeos` text on `porcelain` ≥ 4.5:1. If `#6f2434` misses either, darken
until both pass and record the final hex in the plan.

Final palette: porcelain `#fbfaf7`, ink `#221d18`, caramel `#96682e`,
line `#e9e4db`, error `#9c3d2e`, burdeos `#6f2434`, sanctioned `bg-white`.
(`error` and `burdeos` are near neighbors by design — errors stay slightly
brighter/earthier; do not merge the tokens.)

## Basket model

### Core logic — `src/lib/cesta.ts` (pure, unit-tested)

```ts
type CestaLine =
  | { kind: "producto"; slug: string; quantity: number } // 1..MAX_QUANTITY
  | { kind: "estuche"; mix: Record<string, number> };    // valid estuche mix

type Cesta = { v: 1; lines: CestaLine[] };
```

Pure functions: `addProduct(cesta, slug, quantity)` (merges into an
existing line for the same slug, capped at `MAX_QUANTITY`), `addEstuche
(cesta, mix)` (each estuche is its own line, never merged), `removeLine
(cesta, index)`, `setQuantity(cesta, index, quantity)`, `countItems(cesta)`
(counts boxes: sum of product quantities, plus 1 per estuche line),
`totalCents(cesta, catalog)` (display only — Stripe recomputes
server-side).

### State — `CestaProvider` (React context + localStorage)

Key `lucena-cesta`, JSON payload versioned `{ v: 1, lines }`. Corrupt or
unversioned data resets to empty. Provider mounts in the root layout.

### UI

- **Header:** "Cesta" entry with live item count — always visible,
  including mobile. Opens the panel.
- **Panel (slide-over):** opens on every add and on header click. Lines
  with names and quantities, total, "Finalizar compra" button, link to
  `/cesta`. Simple appearance, no animation choreography.
- **`/cesta` page:** full list — product lines with quantity steppers and
  remove; estuche lines showing their mix (not editable — remove and
  rebuild instead); total; "Finalizar compra"; empty state with a warm
  invitation back to `/#coleccion`.
- **Product page:** the buy button becomes "Añadir a la cesta" (stepper
  stays; adding resets it to 1).
- **Composer:** CTA becomes "Añadir el estuche" — adds the line and opens
  the panel; no direct-to-Stripe from the composer anymore.

### Checkout

`POST /api/checkout` gains a third body shape:
`{ lines: CestaLine[] }` — max 20 lines, at least 1. Server-side
validation reuses the existing rules per line (known slug, quantity
1..MAX_QUANTITY; estuche mix exactly ESTUCHE_SIZE of known slugs). One
Stripe Checkout session with one line item per line (product lines priced
from the catalog; estuche lines via the existing estuche line-item shape).
Error `"Cesta no válida"` (400) for structural failures; per-line failures
reuse the existing Spanish strings.

The existing `{ slug, quantity }` and `{ estuche }` shapes remain accepted
and tested (the UI no longer sends them; the API contract stays stable).

### After payment

`/gracias` clears the basket (small client component; clearing an
already-empty basket is a no-op, so refreshing the page is safe).

## Future-proofing for the content platform (next cycle)

- Basket and checkout reference products ONLY by slug through catalog
  lookup — no category assumptions, no route assumptions.
- Slugs must remain globally unique when categories (tartas, rollos…)
  arrive; the basket then works unchanged.
- No new content is hardcoded into components beyond Spanish UI strings.

## Testing

- `src/lib/cesta.ts`: full unit coverage (merge/cap behavior, estuche
  never merged, remove/set bounds, count and total math, corrupt-state
  reset helper if exposed).
- Route: lines-shape tests mirroring the estuche suite (valid mixed
  basket → 200 with per-line items; empty/oversized/invalid lines → 400;
  `createSession` not called on 400).
- Existing 56 tests keep passing untouched.
- Visual/UX verified via build + curl + phone walkthrough.

## Out of scope (deliberate)

- Promo codes, stock limits, cross-device basket sync, saved baskets,
  panel animations, editing an estuche in place.
- Categories, CMS/admin editing, flexible pages — next cycle by
  agreement.
