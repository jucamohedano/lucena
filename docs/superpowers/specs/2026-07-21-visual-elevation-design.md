# Lucena — Visual Elevation & Estuche Composer: Design

**Date:** 2026-07-21
**Status:** Approved by user (conversation), pending spec review
**Builds on:** `2026-07-21-lucena-cookies-shop-design.md` (merged prototype)

## Goal

Elevate the prototype from "clean scaffold" to a distinctive premium brand
experience — quiet-luxury wow, informed by specialty-coffee and boutique-
patisserie research — and add the site's signature interactive feature: a
build-your-own box ("Crea tu estuche"). Backend flow, palette foundation,
fonts, and test discipline carry over unchanged unless stated here.

## Design principles (from research + psychology)

- Appetite palette: warm baked tones plus a food-native green; no blue near
  product, no red CTAs. The buy CTA stays confident ink — calm, not alarm.
- Specificity beats adjectives: exact numbers (reposo 24 h, lotes de 40)
  are the credibility device.
- Honest scarcity only: "lotes pequeños — horneamos dos veces por semana."
  No countdown timers, no fake stock counts, no fabricated reviews.
- Gift framing: the box is a named object ("el estuche"), not packaging.
- Price anchoring: the custom estuche sits at the top of the price ladder.
- Zero persuasion clutter: no promo banners, no upsell modules, no popups.

## Palette evolution

Existing tokens stay. One added:

| Token | Value | Role |
|---|---|---|
| `porcelain` | `#fbfaf7` | background (unchanged) |
| `ink` | `#221d18` | text, CTAs (unchanged) |
| `caramel` | `#96682e` | warm accent: prices, eyebrows (unchanged) |
| `line` | `#e9e4db` | hairlines (unchanged) |
| `error` | `#9c3d2e` | errors (unchanged) |
| **`laurel`** | **`#42503c`** | **NEW — signature: tasting-note chips, estuche section accents, selected states, footer band** |

`bg-white` remains the sanctioned image-plate neutral. Laurel must pass
contrast (white text on laurel ≥ 4.5:1; laurel text on porcelain ≥ 4.5:1).

## Illustration system

Six hand-crafted SVG illustrations replace the flat circles, one per
variety: a drawn cookie with baked-texture shading, its signature
ingredient visible (chocolate chunks, orange zest curl, pistachio crumb,
rosemary sprig, honey drizzle, vanilla seeds), soft grounding shadow,
consistent lighting/family across all six. Files keep today's paths
(`public/galletas/<slug>.svg`) so existing references don't move. A seventh
illustration: the open estuche (box with assorted cookies) for the composer
page and hero of the estuche section.

## Data model changes (`src/data/products.ts`)

`Product` gains three fields, all Spanish user-facing content:

```ts
sensory: string;      // adjective string, e.g. "Mantequilla dorada, borde crujiente, corazón tierno."
notes: string[];      // exactly 3 tasting notes, e.g. ["Miel de azahar", "Almendra marcona", "Canela"]
ingredients: string[]; // 2-3 "ingredient as character" lines, e.g. "Almendra marcona — molida a la piedra, aporta el corazón tierno"
```

Shop-level constants in the same file: `FICHA` (shared craft facts:
reposo 24 h, lotes de 40, 7 ingredientes) and estuche constants
(`ESTUCHE_SIZE = 12`, `ESTUCHE_PRICE_CENTS = 1750` — deliberately above
the dearest single-variety box so the composer anchors the price ladder).

Catalog tests extend to require the new fields (non-empty, exactly 3 notes).

## Page designs

### Home
1. **Hero:** poster-scale Prata headline; one oversized hero cookie
   illustration cropped at the viewport edge; single CSS entrance
   choreography on load (headline rises/fades, cookie settles; ~1s;
   `prefers-reduced-motion` shows final state instantly — global rule
   already exists). No scroll animations elsewhere.
2. **Claim row:** one quiet line: "Hechas a mano · Lotes pequeños · Sin
   conservantes".
3. **Historia:** existing section plus one first-person maker line
   ("Empecé horneando en la cocina de mi madre, en Lucena.").
4. **Collection grid:** cards gain the sensory line (italic) and the three
   note-chips (laurel-bordered).
5. **Estuche teaser:** laurel-accented band introducing "Crea tu estuche"
   with the estuche illustration and a CTA to `/estuche`.

### Product page (editorial spread, specialty ordering)
Name → sensory line (italic pull-quote) → note chips → price + Comprar
(purchase never gated behind reading) → ficha block (shared numbers +
"Estuche de doce") → description → ingredients-as-characters list.
Layout stays two-column desktop / stacked mobile.

### Estuche composer — `/estuche` (signature feature)
- Client component listing the 6 varieties, each with a −/+ stepper.
- Running counter "N / 12" always visible; CTA "Comprar el estuche —
  17,50 €" enabled only at exactly 12; over-selection impossible (steppers
  disable when the box is full).
- POST to `/api/checkout` with a new body shape:
  `{ estuche: Record<slug, count> }`.
- Server validation (pure function, `src/lib/checkout.ts`): all slugs
  known, counts positive integers, total exactly `ESTUCHE_SIZE`. Price is
  `ESTUCHE_PRICE_CENTS`, server-side only. Stripe line item: name
  "Estuche personalizado (12 galletas)", description listing the mix
  (e.g. "4× Pistacho, 4× Chocolate 70%, 4× Almendra y Miel").
- The existing `{ slug, quantity }` body shape keeps working unchanged;
  the route dispatches on shape. All existing route tests keep passing;
  new tests cover estuche parsing/validation and session params.

### Social share cards ("exposure")
- Open Graph + Twitter metadata on every page (Spanish titles/descriptions).
- Generated OG image via Next's `ImageResponse` (`opengraph-image.tsx`):
  brand wordmark + tagline on porcelain with laurel/caramel accents, built
  at build time, no external services. One default card site-wide; per-
  product cards are out of scope for this iteration.

## Error handling

Composer client errors mirror BuyButton (single Spanish error line,
`role="alert"`). Server returns 400 for invalid estuche bodies with the
existing Spanish error strings pattern ("Estuche no válido").

## Testing

- Extended catalog tests (new fields).
- New pure-logic tests: estuche request parsing (unknown slug, wrong
  total, non-integer counts, valid mix) and estuche session params
  (fixed price, description content, locale).
- Existing 29 tests keep passing untouched in behavior.
- Visual pages verified by build + rendered-HTML checks; final walkthrough
  in the browser.

## Out of scope (deliberate)

- Per-product OG cards, price-transparency breakdown, activity tickers,
  press wall, reviews, subscriptions, multi-item cart beyond the estuche,
  seasonal badges, accounts, webhooks/DB (decided: Stripe dashboard is the
  order book).
