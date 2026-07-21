# Visual Elevation & Estuche Composer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Elevate the merged Lucena prototype to a distinctive premium brand — laurel signature color, illustrated cookies, specialty-style product storytelling, poster hero — and add the build-your-own box at `/estuche` plus social share cards.

**Architecture:** Pure additive evolution of the existing app. The catalog file gains storytelling fields and estuche constants; `src/lib/checkout.ts` gains pure estuche parsing/session functions; the API route dispatches on body shape (`{slug,quantity}` vs `{estuche}`); pages are re-rendered with the new content system; OG metadata + a build-time-generated share image round it out. No new services, no database.

**Tech Stack:** Existing (Next.js App Router, TypeScript, Tailwind v4, Stripe, Vitest) + `next/og` `ImageResponse` (bundled with Next, no new dependency).

**Spec:** `docs/superpowers/specs/2026-07-21-visual-elevation-design.md`

## Global Constraints

- All user-facing copy Spanish; code, comments, docs English.
- Tokens: porcelain `#fbfaf7`, ink `#221d18`, caramel `#96682e`, line `#e9e4db`, error `#9c3d2e`, **laurel `#42503c` (new)**; `bg-white` sanctioned for image plates/bands. Prata display, Work Sans body. No other colors/fonts.
- Prices in integer cents, server-side only. `ESTUCHE_SIZE = 12`, `ESTUCHE_PRICE_CENTS = 1750` (strictly above every single-variety box).
- Spanish error strings; estuche validation failures use `"Estuche no válido"`.
- No promo banners, reviews, counters, upsells. Honest scarcity copy only.
- Motion: hero entrance only, CSS-only; the global `prefers-reduced-motion` rule already neutralizes it. No scroll animations.
- The existing `{ slug, quantity }` checkout contract must keep working byte-identically; all 29 existing tests keep passing.
- TDD for all logic; visual work verified via `npm test` + `npm run build` + curl of rendered HTML.

---

### Task 1: Laurel token + catalog storytelling fields

**Files:**
- Modify: `src/app/globals.css` (add laurel token)
- Modify: `src/data/products.ts` (extend type, add content, add FICHA + estuche constants)
- Modify: `src/data/products.test.ts` (extend tests)

**Interfaces:**
- Consumes: existing `Product`/`products`.
- Produces (used by Tasks 3-7): `Product` gains `sensory: string`, `notes: string[]`, `ingredients: string[]`; new exports `FICHA: readonly { label: string; value: string }[]`, `ESTUCHE_SIZE = 12`, `ESTUCHE_PRICE_CENTS = 1750`. Tailwind classes `text-laurel`, `bg-laurel`, `border-laurel` become available.

- [ ] **Step 1: Write the failing tests**

Append inside the existing `describe("products catalog", ...)` block in `src/data/products.test.ts`, and add the new imports to the existing import line:

```ts
import {
  ESTUCHE_PRICE_CENTS,
  ESTUCHE_SIZE,
  FICHA,
  products,
} from "@/data/products";
```

```ts
  it("has a sensory line, exactly 3 notes, and 2-3 ingredients per product", () => {
    for (const p of products) {
      expect(p.sensory.length).toBeGreaterThan(0);
      expect(p.notes).toHaveLength(3);
      expect(p.ingredients.length).toBeGreaterThanOrEqual(2);
      expect(p.ingredients.length).toBeLessThanOrEqual(3);
    }
  });

  it("prices the estuche strictly above every single-variety box", () => {
    expect(ESTUCHE_SIZE).toBe(12);
    for (const p of products) {
      expect(ESTUCHE_PRICE_CENTS).toBeGreaterThan(p.priceCents);
    }
  });

  it("has shared ficha facts", () => {
    expect(FICHA.length).toBeGreaterThanOrEqual(3);
    for (const f of FICHA) {
      expect(f.label.length).toBeGreaterThan(0);
      expect(f.value.length).toBeGreaterThan(0);
    }
  });
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test`
Expected: FAIL — `ESTUCHE_PRICE_CENTS`/`FICHA` not exported; `sensory` undefined.

- [ ] **Step 3: Extend the catalog**

In `src/data/products.ts`, extend the type:

```ts
export type Product = {
  slug: string;
  name: string;
  description: string;
  sensory: string; // adjective string shown under the name
  notes: string[]; // exactly 3 tasting notes
  ingredients: string[]; // 2-3 "ingredient as character" lines
  priceCents: number; // EUR cents; the only place prices exist
  image: string; // path under /public
};
```

Add to each product these fields (exact content):

| slug | sensory | notes | ingredients |
|---|---|---|---|
| almendra-y-miel | `Mantequilla dorada, corazón tierno, un final de miel de azahar.` | `["Miel de azahar", "Almendra marcona", "Canela"]` | `["Almendra marcona — molida a la piedra, da el corazón tierno", "Miel de azahar de la Subbética — el dulzor que no empalaga"]` |
| chocolate-70 | `Intensa, profunda, con sal en escamas y nada de estridencia.` | `["Cacao de origen único", "Sal en escamas", "Masa reposada"]` | `["Chocolate 70% de origen único — fundido lento, nunca quemado", "Sal en escamas — despierta el cacao en el último bocado"]` |
| naranja-confitada | `Cítrica y luminosa, confitada a fuego lento.` | `["Naranja confitada", "Ralladura fresca", "Canela suave"]` | `["Naranja de la vega — confitada en casa durante seis horas", "Canela de Ceilán — un susurro, no un grito"]` |
| limon-y-romero | `Fresca, herbácea, inesperada.` | `["Limón de la huerta", "Romero recién cortado", "Aceite de oliva"]` | `["Limón de la huerta — ralladura del día", "Romero — cortado la misma mañana del horneado"]` |
| pistacho | `Tostado, cremoso, verde profundo.` | `["Pistacho tostado", "Crema pura", "Flor de sal"]` | `["Pistacho — tostado y molido en el obrador", "Crema de pistacho pura — sin aceites añadidos"]` |
| vainilla-de-madagascar | `Sencilla en apariencia, inolvidable en el paladar.` | `["Vainilla bourbon", "Mantequilla fresca", "Azúcar mascabado"]` | `["Vaina de vainilla bourbon — infusionada 24 horas en mantequilla", "Mantequilla fresca — de lechería, no de fábrica"]` |

Append at the end of the file:

```ts
// Shared craft facts shown on every product page
export const FICHA = [
  { label: "Reposo de la masa", value: "24 horas" },
  { label: "Horneado", value: "En lotes de 40" },
  { label: "Ingredientes", value: "7, nada más" },
] as const;

// Build-your-own box: size and fixed price (above every single box, on purpose)
export const ESTUCHE_SIZE = 12;
export const ESTUCHE_PRICE_CENTS = 1750;
```

In `src/app/globals.css`, add after the `--color-error` line:

```css
  --color-laurel: #42503c;
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test`
Expected: PASS (all suites).

- [ ] **Step 5: Commit**

```bash
git add src/app/globals.css src/data/products.ts src/data/products.test.ts
git commit -m "feat: add laurel token and catalog storytelling fields"
```

---

### Task 2: Illustrated cookies + estuche artwork

**Files:**
- Replace: `public/galletas/<slug>.svg` (6 files)
- Create: `public/galletas/estuche.svg`
- Modify: `src/data/products.test.ts` (estuche asset test)

**Interfaces:**
- Consumes: existing file paths (unchanged, so no code references move).
- Produces: 7 illustration files used by Tasks 5-7.

**Note to controller:** this task needs a design-capable implementer (it is artwork, not transcription). The reference SVG below sets the quality bar and technique; the table defines each variety's elements.

- [ ] **Step 1: Add the failing asset test**

Append inside `describe("products catalog", ...)` in `src/data/products.test.ts`:

```ts
  it("has the estuche illustration", () => {
    expect(
      existsSync(join(process.cwd(), "public", "galletas", "estuche.svg")),
    ).toBe(true);
  });
```

Run: `npm test` — expected: this one test FAILS (file missing).

- [ ] **Step 2: Create the reference illustration** — `public/galletas/almendra-y-miel.svg`, replacing the flat placeholder. Use exactly this technique (layered soft shapes, texture speckles, signature ingredient, grounding shadow — NO text label):

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" role="img" aria-label="Galleta de almendra y miel">
  <rect width="800" height="800" fill="#f3ecdf"/>
  <ellipse cx="400" cy="560" rx="250" ry="46" fill="#221d18" opacity="0.10"/>
  <path d="M400 170c130 0 236 96 240 214 4 122-104 226-240 226s-244-104-240-226C164 266 270 170 400 170Z" fill="#dfb877"/>
  <path d="M400 190c118 0 214 86 218 192 4 110-94 204-218 204s-222-94-218-204C186 276 282 190 400 190Z" fill="#e8c88f"/>
  <path d="M330 250c40-28 100-34 150-12" stroke="#f4e0b6" stroke-width="18" stroke-linecap="round" fill="none" opacity="0.8"/>
  <g fill="#c9a05a" opacity="0.55">
    <circle cx="320" cy="330" r="7"/><circle cx="470" cy="300" r="6"/><circle cx="520" cy="400" r="7"/>
    <circle cx="360" cy="470" r="6"/><circle cx="280" cy="410" r="5"/><circle cx="440" cy="520" r="6"/>
  </g>
  <g fill="#f7f0df" stroke="#c9a05a" stroke-width="3">
    <ellipse cx="370" cy="360" rx="34" ry="14" transform="rotate(-24 370 360)"/>
    <ellipse cx="460" cy="430" rx="34" ry="14" transform="rotate(18 460 430)"/>
    <ellipse cx="330" cy="440" rx="30" ry="12" transform="rotate(40 330 440)"/>
  </g>
  <path d="M300 300c60 40 160 40 210 90 30 30 10 70-30 60" stroke="#b5761f" stroke-width="10" stroke-linecap="round" fill="none" opacity="0.75"/>
</svg>
```

- [ ] **Step 3: Craft the remaining five cookies** to the same standard (same canvas, shadow, two-layer cookie body, texture speckles; swap palette and signature elements — NO text labels):

| File | bg | cookie body (base/top) | signature elements | aria-label |
|---|---|---|---|---|
| `chocolate-70.svg` | `#efe7e1` | `#6b4530` / `#7d5540` | 7-9 chocolate chunks: rounded rects `#3e2723`, varied rotation; 3 flakes of sal `#f7f0df` small rects | `Galleta de chocolate 70%` |
| `naranja-confitada.svg` | `#f6ede2` | `#e0b070` / `#eac084` | 2 half-moon orange slices (`#e59a4f` circle with `#f4c98a` inner wedges); 3 zest curls: thin curved `#c77b3f` strokes | `Galleta de naranja confitada` |
| `limon-y-romero.svg` | `#f2f1e4` | `#e6d98f` / `#eee3a4` | 1 rosemary sprig: `#5d6b4a` stem with 8-10 needle leaves; 2 lemon-zest curls `#c9b636` | `Galleta de limón y romero` |
| `pistacho.svg` | `#eef0e6` | `#cabf7e` / `#d6cc90` | pistachio crumb: 10-12 small `#7d8f5a` irregular polygons/circles clustered on top; one halved pistachio (`#a4b47a` ellipse in `#c8b89a` shell arc) | `Galleta de pistacho` |
| `vainilla-de-madagascar.svg` | `#f7f2e9` | `#ecdcb8` / `#f2e6c9` | 1 vanilla pod: long thin `#4a3728` curved rect, split at end; vanilla seeds: 12-15 tiny `#4a3728` dots scattered | `Galleta de vainilla de Madagascar` |

- [ ] **Step 4: Craft `public/galletas/estuche.svg`** — the open box: porcelain `#fbfaf7` background; laurel `#42503c` box base (rounded rect, subtle darker `#37422f` interior); an open lid tilted behind; four cookie circles visible inside using the body colors from the table above (almendra `#e8c88f`, chocolate `#7d5540`, pistacho `#d6cc90`, naranja `#eac084`), each with 2-3 tiny signature marks; a thin caramel `#96682e` ribbon line across the box front. `aria-label="Estuche de doce galletas"`. Same 800×800 canvas and shadow treatment.

- [ ] **Step 5: Verify**

Run: `npm test` — expected: PASS (estuche test now green; image-existence tests still green).
Run: `npm run dev`, open `http://localhost:3000` — cards show the new illustrations; verify each SVG renders (no parse errors) by curling each file for HTTP 200. Kill the server.

- [ ] **Step 6: Commit**

```bash
git add public/galletas/ src/data/products.test.ts
git commit -m "feat: add illustrated cookies and estuche artwork"
```

---

### Task 3: Estuche checkout logic (pure)

**Files:**
- Modify: `src/lib/checkout.ts`
- Modify: `src/lib/checkout.test.ts`

**Interfaces:**
- Consumes: `Product`, `products`, `ESTUCHE_SIZE`, `ESTUCHE_PRICE_CENTS` from `@/data/products` (Task 1).
- Produces (used by Task 4): `EstucheSelection = { product: Product; count: number }`; `parseEstucheRequest(body: unknown, catalog?: Product[]): { ok: true; selections: EstucheSelection[] } | { ok: false; error: string }`; `buildEstucheSessionParams(selections: EstucheSelection[], origin: string)` — same params shape as `buildSessionParams` but one line item: name `` `Estuche personalizado (${ESTUCHE_SIZE} galletas)` ``, description = mix string `"4× Pistacho, 8× Chocolate 70%"`, `unit_amount: ESTUCHE_PRICE_CENTS`, `quantity: 1`. Still no `stripe` import in this module.

- [ ] **Step 1: Write the failing tests**

Append to `src/lib/checkout.test.ts` (extend the existing import from `@/lib/checkout` with `buildEstucheSessionParams, parseEstucheRequest`, and the import from `@/data/products` with `ESTUCHE_PRICE_CENTS, ESTUCHE_SIZE`):

```ts
describe("parseEstucheRequest", () => {
  const slugA = products[0].slug;
  const slugB = products[1].slug;

  it("accepts a valid mix summing to the estuche size", () => {
    const result = parseEstucheRequest({ estuche: { [slugA]: 4, [slugB]: 8 } });
    expect(result).toEqual({
      ok: true,
      selections: [
        { product: products[0], count: 4 },
        { product: products[1], count: 8 },
      ],
    });
  });

  it("accepts a single-variety estuche", () => {
    expect(parseEstucheRequest({ estuche: { [slugA]: ESTUCHE_SIZE } }).ok).toBe(true);
  });

  it.each([null, "x", 42, [], { estuche: null }, { estuche: [] }, { estuche: "x" }])(
    "rejects malformed body %p",
    (body) => {
      expect(parseEstucheRequest(body).ok).toBe(false);
    },
  );

  it("distinguishes the non-object error from the estuche error", () => {
    expect(parseEstucheRequest(null)).toEqual({
      ok: false,
      error: "Petición no válida",
    });
    expect(parseEstucheRequest({ estuche: null })).toEqual({
      ok: false,
      error: "Estuche no válido",
    });
  });

  it("rejects an unknown slug", () => {
    const result = parseEstucheRequest({ estuche: { "no-existe": 12 } });
    expect(result).toEqual({ ok: false, error: "Estuche no válido" });
  });

  it.each([0, -1, 1.5, "4", NaN])("rejects invalid count %p", (count) => {
    const result = parseEstucheRequest({ estuche: { [slugA]: count } });
    expect(result).toEqual({ ok: false, error: "Estuche no válido" });
  });

  it.each([11, 13, 1])("rejects totals of %p (must be exactly 12)", (n) => {
    const result = parseEstucheRequest({ estuche: { [slugA]: n } });
    expect(result).toEqual({ ok: false, error: "Estuche no válido" });
  });

  it("rejects an empty estuche", () => {
    expect(parseEstucheRequest({ estuche: {} })).toEqual({
      ok: false,
      error: "Estuche no válido",
    });
  });
});

describe("buildEstucheSessionParams", () => {
  it("builds one fixed-price line item describing the mix", () => {
    const selections = [
      { product: products[4], count: 4 },
      { product: products[1], count: 8 },
    ];
    const params = buildEstucheSessionParams(selections, "http://localhost:3000");

    expect(params.mode).toBe("payment");
    expect(params.locale).toBe("es");
    expect(params.line_items).toEqual([
      {
        price_data: {
          currency: "eur",
          product_data: {
            name: `Estuche personalizado (${ESTUCHE_SIZE} galletas)`,
            description: `4× ${products[4].name}, 8× ${products[1].name}`,
          },
          unit_amount: ESTUCHE_PRICE_CENTS,
        },
        quantity: 1,
      },
    ]);
    expect(params.success_url).toBe("http://localhost:3000/gracias");
    expect(params.cancel_url).toBe("http://localhost:3000/cancelado");
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test`
Expected: FAIL — `parseEstucheRequest` is not exported.

- [ ] **Step 3: Implement**

In `src/lib/checkout.ts`, extend the data import to `import { ESTUCHE_PRICE_CENTS, ESTUCHE_SIZE, type Product, products } from "@/data/products";` and append:

```ts
export type EstucheSelection = { product: Product; count: number };

export type EstucheParseResult =
  | { ok: true; selections: EstucheSelection[] }
  | { ok: false; error: string };

export function parseEstucheRequest(
  body: unknown,
  catalog: Product[] = products,
): EstucheParseResult {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { ok: false, error: "Petición no válida" };
  }
  const { estuche } = body as Record<string, unknown>;
  if (typeof estuche !== "object" || estuche === null || Array.isArray(estuche)) {
    return { ok: false, error: "Estuche no válido" };
  }

  const selections: EstucheSelection[] = [];
  let total = 0;
  for (const [slug, count] of Object.entries(estuche)) {
    const product = catalog.find((p) => p.slug === slug);
    if (!product) {
      return { ok: false, error: "Estuche no válido" };
    }
    if (typeof count !== "number" || !Number.isInteger(count) || count < 1) {
      return { ok: false, error: "Estuche no válido" };
    }
    selections.push({ product, count });
    total += count;
  }
  if (total !== ESTUCHE_SIZE) {
    return { ok: false, error: "Estuche no válido" };
  }
  return { ok: true, selections };
}

export function buildEstucheSessionParams(
  selections: EstucheSelection[],
  origin: string,
) {
  const mix = selections.map((s) => `${s.count}× ${s.product.name}`).join(", ");
  return {
    mode: "payment" as const,
    locale: "es" as const,
    line_items: [
      {
        price_data: {
          currency: "eur",
          product_data: {
            name: `Estuche personalizado (${ESTUCHE_SIZE} galletas)`,
            description: mix,
          },
          unit_amount: ESTUCHE_PRICE_CENTS,
        },
        quantity: 1,
      },
    ],
    success_url: `${origin}/gracias`,
    cancel_url: `${origin}/cancelado`,
  };
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/checkout.ts src/lib/checkout.test.ts
git commit -m "feat: add estuche request validation and session params"
```

---

### Task 4: Route dispatch on body shape

**Files:**
- Modify: `src/app/api/checkout/route.ts`
- Modify: `src/app/api/checkout/route.test.ts`

**Interfaces:**
- Consumes: Task 3's `parseEstucheRequest`/`buildEstucheSessionParams`; existing route behavior.
- Produces: `POST /api/checkout` additionally accepts `{ estuche: Record<slug, count> }` → `200 { url }` | `400 { error }`. The `{ slug, quantity }` contract is unchanged. Used by Task 7's `EstucheBuilder`.

- [ ] **Step 1: Write the failing tests**

Append to the `describe("POST /api/checkout", ...)` block in `src/app/api/checkout/route.test.ts` (extend the `@/data/products` import with `ESTUCHE_PRICE_CENTS`):

```ts
  it("returns the session URL for a valid estuche", async () => {
    createSession.mockResolvedValue({ url: "https://checkout.stripe.com/c/estuche" });

    const res = await POST(request({ estuche: { [products[0].slug]: 12 } }));

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ url: "https://checkout.stripe.com/c/estuche" });
    expect(createSession).toHaveBeenCalledWith(
      expect.objectContaining({
        line_items: [
          expect.objectContaining({
            price_data: expect.objectContaining({ unit_amount: ESTUCHE_PRICE_CENTS }),
            quantity: 1,
          }),
        ],
      }),
    );
  });

  it("returns 400 for an estuche that does not sum to 12", async () => {
    const res = await POST(request({ estuche: { [products[0].slug]: 5 } }));
    expect(res.status).toBe(400);
    expect(createSession).not.toHaveBeenCalled();
  });
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test`
Expected: FAIL — estuche body currently hits `parseCheckoutRequest` and 400s on the valid case (test expects 200).

- [ ] **Step 3: Implement the dispatch**

In `src/app/api/checkout/route.ts`, extend the lib import to `import { buildEstucheSessionParams, buildSessionParams, parseCheckoutRequest, parseEstucheRequest } from "@/lib/checkout";` and replace the section between JSON parsing and the key check with:

```ts
  const origin = req.headers.get("origin") ?? "http://localhost:3000";

  let sessionParams;
  if (
    typeof body === "object" &&
    body !== null &&
    !Array.isArray(body) &&
    "estuche" in body
  ) {
    const parsed = parseEstucheRequest(body);
    if (!parsed.ok) {
      return Response.json({ error: parsed.error }, { status: 400 });
    }
    sessionParams = buildEstucheSessionParams(parsed.selections, origin);
  } else {
    const parsed = parseCheckoutRequest(body);
    if (!parsed.ok) {
      return Response.json({ error: parsed.error }, { status: 400 });
    }
    sessionParams = buildSessionParams(parsed.product, parsed.quantity, origin);
  }
```

The key check stays after this block; the `try` block's create call becomes:

```ts
    const session = await stripe.checkout.sessions.create(sessionParams);
```

(The old `const origin = ...` line after the key check is removed — origin now computes once, before the dispatch.)

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test`
Expected: PASS — all route tests including the pre-existing four behaviors.

- [ ] **Step 5: Commit**

```bash
git add src/app/api/checkout/
git commit -m "feat: accept estuche bodies in checkout route"
```

---

### Task 5: Home page elevation

**Files:**
- Modify: `src/app/globals.css` (entrance animation)
- Modify: `src/app/page.tsx` (hero, claim row, historia quote, estuche teaser)
- Modify: `src/components/ProductCard.tsx` (sensory line + note chips)
- Modify: `src/app/layout.tsx` (footer laurel band)

**Interfaces:**
- Consumes: Task 1 fields (`sensory`, `notes`), Task 2 artwork, laurel token.
- Produces: card pattern (sensory + chips) that Task 6 mirrors; `/estuche` teaser links to the page Task 7 creates (404 until then — expected).

- [ ] **Step 1: Add the entrance animation to `src/app/globals.css`** (after the `@theme` block, before the reduced-motion rule):

```css
@keyframes rise-in {
  from {
    opacity: 0;
    transform: translateY(24px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.hero-enter {
  animation: rise-in 0.7s cubic-bezier(0.22, 1, 0.36, 1) both;
}

.hero-enter-late {
  animation: rise-in 0.9s cubic-bezier(0.22, 1, 0.36, 1) 0.25s both;
}
```

- [ ] **Step 2: Replace `src/app/page.tsx`**

```tsx
import Link from "next/link";
import { products } from "@/data/products";
import { ProductCard } from "@/components/ProductCard";

export default function Home() {
  return (
    <>
      <section className="overflow-hidden">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-6 pb-20 pt-20 sm:pt-24 md:grid-cols-[3fr_2fr]">
          <div className="hero-enter">
            <p className="text-sm uppercase tracking-[0.25em] text-caramel">
              Obrador artesano · Lucena
            </p>
            <h1 className="mt-6 font-display text-5xl leading-[1.05] sm:text-7xl">
              Las mejores galletas del mundo se hacen a mano.
            </h1>
            <p className="mt-6 max-w-xl text-lg text-ink/70">
              Pequeñas tandas, ingredientes nobles y el tiempo que cada receta
              merece. Sin atajos, sin conservantes, sin prisa.
            </p>
            <a
              href="#coleccion"
              className="mt-10 inline-block border border-ink px-8 py-3 text-sm uppercase tracking-widest transition-colors hover:bg-ink hover:text-porcelain focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel"
            >
              Ver la colección
            </a>
          </div>
          <div className="hero-enter-late hidden md:block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/galletas/almendra-y-miel.svg"
              alt=""
              aria-hidden="true"
              className="w-full translate-x-16 scale-150"
            />
          </div>
        </div>
      </section>

      <p className="border-y border-line py-4 text-center text-sm uppercase tracking-[0.3em] text-ink/60">
        Hechas a mano · Lotes pequeños · Sin conservantes
      </p>

      <section className="bg-white">
        <div className="mx-auto max-w-5xl px-6 py-20">
          <h2 className="font-display text-2xl sm:text-3xl">Nuestra historia</h2>
          <p className="mt-6 max-w-2xl leading-relaxed text-ink/70">
            Todo empezó en una cocina de Lucena, con un horno pequeño y una
            receta heredada. Hoy seguimos haciendo cada galleta igual que el
            primer día: a mano, en tandas pequeñas y con ingredientes que
            elegimos uno a uno. No sabemos hacerlas más rápido. Sabemos
            hacerlas mejor.
          </p>
          <p className="mt-8 max-w-2xl font-display text-xl text-laurel">
            «Empecé horneando en la cocina de mi madre, en Lucena. Horneamos
            dos veces por semana; cuando se acaba, se acaba.»
          </p>
        </div>
      </section>

      <section id="coleccion" className="mx-auto max-w-5xl scroll-mt-16 px-6 py-20">
        <h2 className="font-display text-2xl sm:text-3xl">La colección</h2>
        <div className="mt-10 grid grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <ProductCard key={product.slug} product={product} />
          ))}
        </div>
      </section>

      <section className="bg-laurel text-porcelain">
        <div className="mx-auto grid max-w-5xl grid-cols-1 items-center gap-10 px-6 py-20 md:grid-cols-2">
          <div>
            <p className="text-sm uppercase tracking-[0.25em] text-porcelain/70">
              El estuche
            </p>
            <h2 className="mt-4 font-display text-3xl sm:text-4xl">
              Doce galletas, a tu gusto.
            </h2>
            <p className="mt-4 max-w-md text-porcelain/80">
              Elige entre las seis recetas y compón tu propio estuche. Para
              regalar, o para no compartir.
            </p>
            <Link
              href="/estuche"
              className="mt-8 inline-block border border-porcelain px-8 py-3 text-sm uppercase tracking-widest transition-colors hover:bg-porcelain hover:text-laurel focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel"
            >
              Crea tu estuche
            </Link>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/galletas/estuche.svg"
            alt=""
            aria-hidden="true"
            className="w-full max-w-sm justify-self-center"
          />
        </div>
      </section>
    </>
  );
}
```

- [ ] **Step 3: Update `src/components/ProductCard.tsx`** — replace the block after the image `div` with:

```tsx
      <div className="mt-4 flex items-baseline justify-between gap-4">
        <h3 className="font-display text-lg">{product.name}</h3>
        <p className="text-sm text-ink/60">{formatPriceEUR(product.priceCents)}</p>
      </div>
      <p className="mt-1 text-sm italic text-ink/60">{product.sensory}</p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {product.notes.map((note) => (
          <li
            key={note}
            className="rounded-full border border-laurel/40 px-3 py-1 text-xs text-laurel"
          >
            {note}
          </li>
        ))}
      </ul>
```

- [ ] **Step 4: Update the footer in `src/app/layout.tsx`** — replace the `<footer>` element with:

```tsx
        <footer className="bg-laurel">
          <div className="mx-auto max-w-5xl px-6 py-10 text-sm text-porcelain/70">
            <p>Lucena — obrador artesano. Hecho a mano, en pequeñas tandas.</p>
          </div>
        </footer>
```

- [ ] **Step 5: Verify**

Run: `npm test` (PASS) and `npm run build` (success). Then `npm run dev` + curl `http://localhost:3000`: HTML contains "Hechas a mano · Lotes pequeños · Sin conservantes", "Crea tu estuche", and at least one note chip (e.g. "Miel de azahar"). Kill the server.

- [ ] **Step 6: Commit**

```bash
git add src/app/globals.css src/app/page.tsx src/components/ProductCard.tsx src/app/layout.tsx
git commit -m "feat: elevate home page with hero choreography, claims, and estuche teaser"
```

---

### Task 6: Editorial product page

**Files:**
- Modify: `src/app/galletas/[slug]/page.tsx`

**Interfaces:**
- Consumes: Task 1 fields (`sensory`, `notes`, `ingredients`, `FICHA`), existing `BuyButton`, `formatPriceEUR`.
- Produces: the final product-page layout; no interface consumed by later tasks.

- [ ] **Step 1: Replace the component body of `src/app/galletas/[slug]/page.tsx`** (imports gain `FICHA` from `@/data/products`; `generateStaticParams` and the `params` handling stay exactly as they are):

```tsx
  return (
    <article className="mx-auto grid max-w-5xl grid-cols-1 gap-12 px-6 py-16 sm:py-24 md:grid-cols-2">
      <div className="border border-line bg-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={product.image} alt={product.name} className="aspect-square w-full" />
      </div>
      <div className="flex flex-col justify-center">
        <p className="text-sm uppercase tracking-[0.25em] text-caramel">
          El estuche de doce
        </p>
        <h1 className="mt-4 font-display text-3xl sm:text-4xl">{product.name}</h1>
        <p className="mt-4 font-display text-lg italic text-ink/70">
          {product.sensory}
        </p>
        <ul className="mt-4 flex flex-wrap gap-2">
          {product.notes.map((note) => (
            <li
              key={note}
              className="rounded-full border border-laurel/40 px-3 py-1 text-xs text-laurel"
            >
              {note}
            </li>
          ))}
        </ul>
        <p className="mt-8 font-display text-2xl">
          {formatPriceEUR(product.priceCents)}
        </p>
        <BuyButton slug={product.slug} />
        <dl className="mt-10 grid grid-cols-3 gap-4 border-y border-line py-6">
          {FICHA.map((f) => (
            <div key={f.label}>
              <dt className="text-xs uppercase tracking-widest text-ink/50">
                {f.label}
              </dt>
              <dd className="mt-1 text-sm">{f.value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-6 leading-relaxed text-ink/70">{product.description}</p>
        <h2 className="mt-8 text-sm uppercase tracking-[0.25em] text-laurel">
          Ingredientes con nombre propio
        </h2>
        <ul className="mt-3 space-y-2">
          {product.ingredients.map((line) => (
            <li key={line} className="text-sm leading-relaxed text-ink/70">
              {line}
            </li>
          ))}
        </ul>
        <p className="mt-8 text-xs text-ink/40">
          Pago seguro gestionado por Stripe. Prototipo en modo de pruebas: no
          se realizará ningún cargo real.
        </p>
      </div>
    </article>
  );
```

- [ ] **Step 2: Verify**

Run: `npm test` (PASS), `npm run build` (success, 6 SSG pages). `npm run dev` + curl `http://localhost:3000/galletas/pistacho`: HTML contains "Tostado, cremoso", "Reposo de la masa", "Ingredientes con nombre propio". Kill the server.

- [ ] **Step 3: Commit**

```bash
git add src/app/galletas/
git commit -m "feat: editorial product page with cata, ficha, and ingredients"
```

---

### Task 7: Estuche composer

**Files:**
- Create: `src/components/EstucheBuilder.tsx`
- Create: `src/app/estuche/page.tsx`
- Modify: `src/app/layout.tsx` (nav link)

**Interfaces:**
- Consumes: `products`, `ESTUCHE_SIZE`, `ESTUCHE_PRICE_CENTS` (Task 1), `formatPriceEUR` (existing), `POST /api/checkout` estuche contract (Task 4), estuche artwork (Task 2).
- Produces: `/estuche` route; nav entry.

- [ ] **Step 1: Create `src/components/EstucheBuilder.tsx`**

```tsx
"use client";

import { useState } from "react";
import { ESTUCHE_PRICE_CENTS, ESTUCHE_SIZE, products } from "@/data/products";
import { formatPriceEUR } from "@/lib/format";

export function EstucheBuilder() {
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
  const full = total >= ESTUCHE_SIZE;

  function adjust(slug: string, delta: number) {
    setStatus((s) => (s === "error" ? "idle" : s));
    setCounts((current) => ({
      ...current,
      [slug]: Math.max(0, (current[slug] ?? 0) + delta),
    }));
  }

  async function handleBuy() {
    setStatus("loading");
    const estuche = Object.fromEntries(
      Object.entries(counts).filter(([, n]) => n > 0),
    );
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ estuche }),
      });
      const data: { url?: string } = await res.json();
      if (!res.ok || !data.url) throw new Error("checkout failed");
      window.location.assign(data.url);
    } catch {
      setStatus("error");
    }
  }

  return (
    <div>
      <ul className="divide-y divide-line border-y border-line">
        {products.map((product) => {
          const count = counts[product.slug] ?? 0;
          return (
            <li
              key={product.slug}
              className="flex items-center justify-between gap-4 py-4"
            >
              <div className="min-w-0">
                <h3 className="font-display text-lg">{product.name}</h3>
                <p className="truncate text-sm italic text-ink/60">
                  {product.sensory}
                </p>
              </div>
              <div className="flex shrink-0 items-center border border-line">
                <button
                  type="button"
                  aria-label={`Quitar una de ${product.name}`}
                  disabled={count <= 0}
                  onClick={() => adjust(product.slug, -1)}
                  className="px-4 py-2 text-lg disabled:opacity-40 enabled:hover:bg-line/50 focus-visible:outline-2 focus-visible:outline-caramel"
                >
                  −
                </button>
                <span aria-live="polite" className="w-8 text-center tabular-nums">
                  {count}
                </span>
                <button
                  type="button"
                  aria-label={`Añadir una de ${product.name}`}
                  disabled={full}
                  onClick={() => adjust(product.slug, 1)}
                  className="px-4 py-2 text-lg disabled:opacity-40 enabled:hover:bg-line/50 focus-visible:outline-2 focus-visible:outline-caramel"
                >
                  +
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-6">
        <p className="font-display text-2xl" aria-live="polite">
          {total} / {ESTUCHE_SIZE}
          <span className="ml-3 text-base text-ink/60">
            {full ? "Estuche completo" : "galletas elegidas"}
          </span>
        </p>
        <button
          type="button"
          onClick={handleBuy}
          disabled={total !== ESTUCHE_SIZE || status === "loading"}
          className="border border-ink bg-ink px-8 py-3 text-sm uppercase tracking-widest text-porcelain transition-colors enabled:hover:border-laurel enabled:hover:bg-laurel disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel"
        >
          {status === "loading"
            ? "Un momento…"
            : `Comprar el estuche — ${formatPriceEUR(ESTUCHE_PRICE_CENTS)}`}
        </button>
      </div>
      {status === "error" && (
        <p role="alert" className="mt-4 text-sm text-error">
          No se ha podido iniciar el pago. Inténtalo de nuevo.
        </p>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Create `src/app/estuche/page.tsx`**

```tsx
import type { Metadata } from "next";
import { EstucheBuilder } from "@/components/EstucheBuilder";

export const metadata: Metadata = {
  title: "Crea tu estuche — Lucena",
  description:
    "Compón tu propio estuche de doce galletas artesanas eligiendo entre nuestras seis recetas.",
};

export default function EstuchePage() {
  return (
    <section className="mx-auto max-w-3xl px-6 py-16 sm:py-24">
      <p className="text-sm uppercase tracking-[0.25em] text-caramel">
        El estuche
      </p>
      <h1 className="mt-4 font-display text-4xl sm:text-5xl">
        Doce galletas, a tu gusto.
      </h1>
      <p className="mt-4 max-w-xl text-ink/70">
        Elige entre las seis recetas hasta completar las doce. Nosotros lo
        envolvemos como merece.
      </p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/galletas/estuche.svg"
        alt=""
        aria-hidden="true"
        className="mx-auto mt-10 w-full max-w-xs"
      />
      <h2 className="sr-only">Las recetas</h2>
      <div className="mt-10">
        <EstucheBuilder />
      </div>
    </section>
  );
}
```

- [ ] **Step 3: Add the nav link in `src/app/layout.tsx`** — inside the header's flex container, next to the existing "La colección" link, add before it:

```tsx
            <nav className="flex items-center gap-6">
              <Link
                href="/estuche"
                className="text-sm text-ink/70 transition-colors hover:text-caramel focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel"
              >
                Crea tu estuche
              </Link>
              <Link
                href="/#coleccion"
                className="text-sm text-ink/70 transition-colors hover:text-caramel focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel"
              >
                La colección
              </Link>
            </nav>
```

(replacing the single "La colección" link element; the brand wordmark link stays as-is).

- [ ] **Step 4: Verify**

Run: `npm test` (PASS), `npm run build` (success — `/estuche` appears as a static route). `npm run dev`:
- curl `http://localhost:3000/estuche` → 200, contains "Doce galletas, a tu gusto".
- curl POST `/api/checkout` with `{"estuche":{"pistacho":5}}` → 400.
Kill the server.

- [ ] **Step 5: Commit**

```bash
git add src/components/EstucheBuilder.tsx src/app/estuche/ src/app/layout.tsx
git commit -m "feat: add estuche composer page"
```

---

### Task 8: Social share cards

**Files:**
- Create: `src/app/opengraph-image.tsx`
- Modify: `src/app/layout.tsx` (metadata: metadataBase + openGraph)

**Interfaces:**
- Consumes: brand tokens (hex values inlined — Tailwind doesn't apply inside `ImageResponse`).
- Produces: `/opengraph-image` route + OG/Twitter meta tags on every page.

- [ ] **Step 1: Create `src/app/opengraph-image.tsx`**

```tsx
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Lucena — Galletas artesanas hechas a mano";

export default async function OgImage() {
  const prata = await readFile(
    join(process.cwd(), "src", "assets", "prata-regular.ttf"),
  );

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#fbfaf7",
          color: "#221d18",
        }}
      >
        <div style={{ fontSize: 40, letterSpacing: 12, color: "#96682e" }}>
          OBRADOR ARTESANO
        </div>
        <div style={{ marginTop: 16, fontSize: 140, fontFamily: "Prata" }}>
          Lucena
        </div>
        <div style={{ marginTop: 24, width: 140, height: 6, backgroundColor: "#42503c" }} />
        <div style={{ marginTop: 24, fontSize: 36, color: "#221d18" }}>
          Las mejores galletas del mundo se hacen a mano.
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [{ name: "Prata", data: prata, style: "normal", weight: 400 }],
    },
  );
}
```

Font: `src/assets/prata-regular.ttf` + `src/assets/OFL-prata.txt` (OFL license), committed to the repo — loaded at render time via `fs`, no runtime fetch.

- [ ] **Step 2: Extend metadata in `src/app/layout.tsx`** — replace the `metadata` export with:

```tsx
export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL ?? "http://localhost:3000"),
  title: "Lucena — Galletas artesanas hechas a mano",
  description:
    "Obrador artesano de galletas en Lucena. Ingredientes nobles, manos expertas y recetas de siempre.",
  openGraph: {
    title: "Lucena — Galletas artesanas hechas a mano",
    description:
      "Hechas a mano, en lotes pequeños, sin conservantes. Elige tu receta o crea tu propio estuche de doce.",
    type: "website",
    locale: "es_ES",
  },
  twitter: {
    card: "summary_large_image",
  },
};
```

- [ ] **Step 3: Verify**

Run: `npm run build` (success). `npm run dev`:
- curl `http://localhost:3000` and confirm the HTML head contains `og:title`, `og:image`, and `twitter:card` meta tags.
- curl -s -o /dev/null -w "%{http_code}" `http://localhost:3000/opengraph-image` → 200.
Run: `npm test` → PASS. Kill the server.

- [ ] **Step 4: Commit**

```bash
git add src/app/opengraph-image.tsx src/app/layout.tsx
git commit -m "feat: add Open Graph metadata and share card"
```

---

### Task 9: Full verification + design polish

**Files:**
- Modify: whatever the polish requires (token-based tweaks only)

**Interfaces:**
- Consumes: everything above.
- Produces: the verified, polished branch ready for final review.

- [ ] **Step 1: Full checks**

Run: `npm test` → all tests PASS. `npm run build` → success (routes: `/`, 6× `/galletas/[slug]`, `/estuche`, `/gracias`, `/cancelado`, `/opengraph-image`, `POST /api/checkout`).

- [ ] **Step 2: Flow checks with the dev server**

- curl POST `/api/checkout` `{"slug":"pistacho","quantity":2}` → 200 with URL (test key configured in `.env.local`).
- curl POST `/api/checkout` `{"estuche":{"pistacho":4,"chocolate-70":8}}` → 200 with URL.
- curl POST `/api/checkout` `{"estuche":{"pistacho":4}}` → 400.
- curl `/`, `/estuche`, `/galletas/almendra-y-miel` → 200 each.

- [ ] **Step 3: Design polish pass** (code inspection at 375px/1440px mental widths; token-based fixes only): spacing rhythm across the new sections; chips wrap gracefully on mobile; hero doesn't overflow horizontally on small screens (the hero image is `hidden md:block` — verify); laurel contrast (porcelain-on-laurel text ≥ 4.5:1); focus-visible present on every new interactive element; display serif reserved for headings/brand/prices/quotes.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "polish: verification and design pass for visual elevation"
```
