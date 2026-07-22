# Lucena — Content Platform & Listo-para-Vender: Design

**Date:** 2026-07-22
**Status:** Approved by user (conversation), pending spec review
**Builds on:** `2026-07-22-cesta-burdeos-design.md` (Phase A of the same
implementation plan; this spec covers Phases B and C)

## Goal

Make the whole site editable by a non-engineer — products, categories,
pages, texts, settings — through a git-backed admin (Keystatic), and close
the gaps between "beautiful prototype" and "can actually sell": shipping,
availability, legal pages, IVA labeling, image optimization, SEO and
analytics. Speed stays non-negotiable: everything continues to pre-render
statically; the admin adds zero runtime cost to visitors.

---

## Phase B: Content platform (Keystatic)

### Admin

- Keystatic admin mounted at `/keystatic` (dev: local mode editing the
  repo's files directly; deployed: GitHub mode — each save is a commit,
  the site rebuilds). Spanish field labels throughout.
- Editors = GitHub collaborators on the repo. No other auth system.
- Version risk: the implementer must verify `@keystatic/next` supports
  the installed Next 16 before building on it; if incompatible, STOP and
  escalate (fallback architecture is a hand-rolled JSON-content loader
  with the same content model, deferring the admin UI).

### Content model (collections and singletons)

**`categorias`** (collection): `slug`, `nombre`, `descripcion`, `orden`
(number, drives nav order), `mostrarEnMenu` (bool).

**`productos`** (collection): `slug`, `nombre`, `categoria` (relation),
`descripcion`, `sensorial` (one line), `notas` (exactly 3), `ingredientes`
(2-3 lines), `precioCents` (integer > 0), `imagen` (upload → stored in the
repo), `disponible` (bool, default true), `formato` (e.g. "Caja de doce
galletas" — the eyebrow text, per product).

**`paginas`** (collection): `slug`, `titulo`, `mostrarEnMenu` (bool),
`contenido` (rich document: headings, paragraphs, images).

**Singletons:** `inicio` (hero headline/sub, claim row, historia text,
maker quote), `estuche` (page title/intro, `precioCents` — server-read),
`resultado` (gracias + cancelado texts), `ajustes` (brand name, footer
line, contact: WhatsApp/Instagram/email; shipping: `envioCents`,
`gratisDesdeCents`).

### Loader — `src/lib/content.ts` (typed, build-time)

Single module the app reads content through: `getProductos()`,
`getProducto(slug)`, `getCategorias()`, `getPaginas()`, plus singleton
getters. Returns the same `Product` shape the app uses today, extended
with `categoria`, `disponible`, `formato`. `src/data/products.ts` is
removed; checkout logic takes its catalog from the loader (still
server-side only). The estuche constants move: price → `estuche`
singleton, size stays a code constant (12).

### Routes and navigation

- `/[categoria]/[producto]` — product pages (today's `/galletas/pistacho`
  survives unchanged as the first category).
- `/[slug]` — resolves to a category page (its products in a grid) or a
  content page; 404 otherwise. Reserved slugs that content may not use:
  `estuche`, `cesta`, `gracias`, `cancelado`, `keystatic`, `api`.
- Header nav generated: categories (by `orden`) + pages with
  `mostrarEnMenu` + Crea tu estuche + Cesta.
- Home: hero + claim + historia from `inicio`; collection sections per
  category (in order); estuche teaser.

### Estuche in a multi-category world

The composer offers products of the `galletas` category only, and only
those `disponible`. Price/size validation stays server-side.

### Migration & integrity

- The 6 existing products, all page texts, and settings migrate 1:1 into
  content files; visual output identical before/after (verified).
- Integrity tests run against the loader: globally-unique slugs, exactly
  3 notas, positive integer prices, images exist, category references
  valid, reserved slugs unused. A violating edit fails the build — the
  live site keeps its last good version.

---

## Phase C: Listo para vender

### Shipping and pickup (checkout)

Stripe Checkout gains: `shipping_address_collection` (ES),
`phone_number_collection`, and two shipping options built from `ajustes`:
"Envío a domicilio" (`envioCents`; free when the order total ≥
`gratisDesdeCents`) and "Recogida en el obrador" (0 €). Applies to all
three body shapes. Session-param builders stay pure and unit-tested.

### IVA

Prices are IVA-inclusive (B2C Spain). Price displays gain a quiet "IVA
incluido" note (product page, cesta, composer CTA area — once per view,
not per line). No Stripe Tax integration yet (documented as later).

### Disponible / Agotado

- Product page: buy area replaced by "Agotado — vuelve pronto" (no
  purchase path); cards show a quiet "Agotado" badge; composer excludes
  non-disponible products.
- Server: checkout validation rejects non-disponible slugs (in any body
  shape) with `"Producto no disponible"` (400) — availability is enforced
  server-side, not just hidden in the UI.

### Legal pages

Three seeded `paginas` drafts: `aviso-legal`, `privacidad`,
`condiciones-de-venta` (Spanish drafts; condiciones mention perishable
goods and IVA-inclusive pricing). Linked from the footer. Clearly marked
in the spec and README as drafts requiring professional review before
real sales — this project does not provide legal advice.

### Images

Content images render through `next/image` (sizing, lazy loading, modern
formats). The illustration SVGs may keep plain `<img>` where they are
decorative; any editor-uploaded raster image must go through the
optimizer.

### SEO & analytics

- `generateMetadata` per product/category/page from content (Spanish
  titles/descriptions); `sitemap.ts` and `robots.ts` generated from
  content. The single site-wide OG card stays (per-product cards remain
  out of scope).
- Vercel Analytics component (cookieless — no consent banner needed).
  Inactive until deployed on Vercel; harmless locally.

---

## Testing (both phases)

- Loader + integrity suite (replaces the current catalog data tests).
- Checkout: availability-rejection tests; shipping-option param tests;
  all existing suites keep passing (adapted to the loader's catalog).
- Admin is exercised manually (create/edit/delete each content type once
  in dev, verifying files + rebuilt pages).

## Out of scope (deliberate)

Order webhooks/custom emails, invoicing, Stripe Tax, promo codes,
multi-language, stock counts, editor roles/permissions beyond GitHub
access, live preview, scheduled publishing, per-product OG images.
