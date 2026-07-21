# Lucena Cookies Shop Prototype — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Spanish-language Next.js prototype shop that showcases handmade artisan cookies and sells them end to end through Stripe Checkout in test mode.

**Architecture:** Static-first Next.js App Router site. The catalog is a single typed TypeScript file (no database). One server route (`POST /api/checkout`) validates the request, looks the price up server-side, creates a Stripe Checkout Session, and returns its URL; the browser redirects to Stripe's hosted payment page and returns to `/gracias` or `/cancelado`.

**Tech Stack:** Next.js (App Router) · TypeScript · Tailwind CSS v4 · Stripe Checkout (`stripe` npm package) · Vitest

**Spec:** `docs/superpowers/specs/2026-07-21-lucena-cookies-shop-design.md`

## Global Constraints

- All user-facing copy is Spanish; code, comments, and docs are English.
- Currency is EUR. Prices are integer cents (`priceCents`) and live ONLY in `src/data/products.ts`; the client never sends a price.
- No database. Editing `src/data/products.ts` is how the catalog changes.
- Stripe test mode only. `STRIPE_SECRET_KEY` lives in `.env.local` (git-ignored). Never use a `NEXT_PUBLIC_` prefix for it.
- Design direction: elegant minimalist ("luxury patisserie"). Tokens: porcelain `#fbfaf7` background, ink `#221d18`, caramel accent `#96682e`, hairline `#e9e4db`, error `#9c3d2e`; pure white (`bg-white`) is the sanctioned neutral for image plates and content bands. Display font Prata, body font Work Sans.
- Tests run with `npm test` (Vitest). TDD for all logic; visual pages are verified by running the app.
- Commit after every task (small, frequent commits).

---

### Task 1: Scaffold the Next.js app

**Files:**
- Create: entire Next.js scaffold at repo root (`package.json`, `src/app/*`, `tsconfig.json`, …) via `create-next-app`
- Create: `.env.example`
- Modify: `.gitignore` (un-ignore `.env.example`)

**Interfaces:**
- Consumes: nothing (empty repo except `docs/`).
- Produces: a running Next.js + TypeScript + Tailwind app with `@/*` import alias mapped to `src/*`; later tasks create files under `src/`.

- [ ] **Step 1: Check Node version**

Run: `node --version`
Expected: v20 or newer. If older, stop and report — Next.js requires it.

- [ ] **Step 2: Scaffold**

Run from the repo root:

```bash
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --turbopack --use-npm --yes
```

`create-next-app` tolerates the existing `docs/` and `.git`. If it still refuses because the directory is not empty, run:

```bash
mv docs ../lucena-docs-backup
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --turbopack --use-npm --yes
mv ../lucena-docs-backup docs
```

- [ ] **Step 3: Verify the build**

Run: `npm run build`
Expected: build completes with no errors.

- [ ] **Step 4: Create `.env.example` and un-ignore it**

Create `.env.example`:

```bash
# Stripe TEST secret key — dashboard.stripe.com (test mode) → Developers → API keys
STRIPE_SECRET_KEY=sk_test_replace_me
```

Append to `.gitignore`:

```
!.env.example
```

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "chore: scaffold Next.js app with TypeScript and Tailwind"
```

---

### Task 2: Vitest setup + price formatter

**Files:**
- Create: `vitest.config.ts`
- Create: `src/lib/format.ts`
- Test: `src/lib/format.test.ts`
- Modify: `package.json` (add `test` script)

**Interfaces:**
- Consumes: scaffold from Task 1.
- Produces: `formatPriceEUR(cents: number): string` — e.g. `1400` → `"14,00 €"`. Used by Tasks 7 and 8. Also the `npm test` command used by every later task.

- [ ] **Step 1: Install test dependencies**

```bash
npm install -D vitest
```

- [ ] **Step 2: Create `vitest.config.ts`**

```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    environment: "node",
  },
});
```

Add to `package.json` `"scripts"`:

```json
"test": "vitest run"
```

- [ ] **Step 3: Write the failing test**

Create `src/lib/format.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { formatPriceEUR } from "@/lib/format";

describe("formatPriceEUR", () => {
  it("formats cents as Spanish euros", () => {
    // es-ES formatting uses a non-breaking space before the symbol
    expect(formatPriceEUR(1400)).toMatch(/^14,00\s€$/u);
  });

  it("formats amounts with cents", () => {
    expect(formatPriceEUR(1650)).toMatch(/^16,50\s€$/u);
  });
});
```

- [ ] **Step 4: Run test to verify it fails**

Run: `npm test`
Expected: FAIL — cannot resolve `@/lib/format`.

- [ ] **Step 5: Write minimal implementation**

Create `src/lib/format.ts`:

```ts
const eur = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: "EUR",
});

export function formatPriceEUR(cents: number): string {
  return eur.format(cents / 100);
}
```

- [ ] **Step 6: Run test to verify it passes**

Run: `npm test`
Expected: PASS (2 tests).

- [ ] **Step 7: Commit**

```bash
git add vitest.config.ts src/lib/format.ts src/lib/format.test.ts package.json package-lock.json
git commit -m "feat: add Vitest setup and EUR price formatter"
```

---

### Task 3: Product catalog + placeholder images

**Files:**
- Create: `src/data/products.ts`
- Create: `public/galletas/<slug>.svg` (6 files)
- Test: `src/data/products.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces: `type Product = { slug: string; name: string; description: string; priceCents: number; image: string }` and `export const products: Product[]` (6 items). Used by Tasks 4, 7, 8.

- [ ] **Step 1: Write the failing test**

Create `src/data/products.test.ts`:

```ts
import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { products } from "@/data/products";

describe("products catalog", () => {
  it("has 6 products", () => {
    expect(products).toHaveLength(6);
  });

  it("has unique slugs", () => {
    const slugs = products.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("has URL-safe slugs", () => {
    for (const p of products) {
      expect(p.slug).toMatch(/^[a-z0-9-]+$/);
    }
  });

  it("has positive integer prices in cents", () => {
    for (const p of products) {
      expect(Number.isInteger(p.priceCents)).toBe(true);
      expect(p.priceCents).toBeGreaterThan(0);
    }
  });

  it("points every image at an existing file under public/", () => {
    for (const p of products) {
      expect(existsSync(join(process.cwd(), "public", p.image))).toBe(true);
    }
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test`
Expected: FAIL — cannot resolve `@/data/products`.

- [ ] **Step 3: Create the catalog**

Create `src/data/products.ts`:

```ts
export type Product = {
  slug: string;
  name: string;
  description: string;
  priceCents: number; // EUR cents; the only place prices exist
  image: string; // path under /public
};

export const products: Product[] = [
  {
    slug: "almendra-y-miel",
    name: "Almendra y Miel",
    description:
      "Almendra marcona molida a la piedra y miel de azahar de la Subbética. Crujiente por fuera, tierna por dentro: la galleta con la que empezó todo.",
    priceCents: 1400,
    image: "/galletas/almendra-y-miel.svg",
  },
  {
    slug: "chocolate-70",
    name: "Chocolate 70%",
    description:
      "Chocolate negro de origen único al 70%, sal en escamas y masa reposada 24 horas. Intensa, profunda y nada dulzona.",
    priceCents: 1500,
    image: "/galletas/chocolate-70.svg",
  },
  {
    slug: "naranja-confitada",
    name: "Naranja Confitada",
    description:
      "Naranja confitada en casa a fuego lento, ralladura fresca y un toque de canela. El sabor del sur en cada bocado.",
    priceCents: 1450,
    image: "/galletas/naranja-confitada.svg",
  },
  {
    slug: "limon-y-romero",
    name: "Limón y Romero",
    description:
      "Limón de la huerta y romero recién cortado. Fresca, herbácea y sorprendente: nuestra galleta más atrevida.",
    priceCents: 1350,
    image: "/galletas/limon-y-romero.svg",
  },
  {
    slug: "pistacho",
    name: "Pistacho",
    description:
      "Pistacho tostado y molido en el obrador, con un corazón de crema de pistacho puro. La favorita de quienes ya lo han probado todo.",
    priceCents: 1650,
    image: "/galletas/pistacho.svg",
  },
  {
    slug: "vainilla-de-madagascar",
    name: "Vainilla de Madagascar",
    description:
      "Vaina de vainilla bourbon infusionada en mantequilla fresca. Sencilla en apariencia, inolvidable en el paladar.",
    priceCents: 1400,
    image: "/galletas/vainilla-de-madagascar.svg",
  },
];
```

- [ ] **Step 4: Create the 6 placeholder SVGs**

For each product create `public/galletas/<slug>.svg` from this template, substituting `BG`, `FG`, and `LABEL` from the table below:

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" role="img" aria-label="LABEL">
  <rect width="800" height="800" fill="BG"/>
  <circle cx="400" cy="400" r="230" fill="FG"/>
  <circle cx="400" cy="400" r="230" fill="none" stroke="#221d18" stroke-opacity="0.08" stroke-width="2"/>
  <text x="400" y="424" font-family="Georgia, serif" font-size="40" text-anchor="middle" fill="#221d18" opacity="0.55">LABEL</text>
</svg>
```

| File | BG | FG | LABEL |
|---|---|---|---|
| `almendra-y-miel.svg` | `#f3ecdf` | `#e3cfa4` | Almendra y Miel |
| `chocolate-70.svg` | `#efe7e1` | `#8a5a3b` | Chocolate 70% |
| `naranja-confitada.svg` | `#f6ede2` | `#e0a568` | Naranja Confitada |
| `limon-y-romero.svg` | `#f2f1e4` | `#dcd88f` | Limón y Romero |
| `pistacho.svg` | `#eef0e6` | `#b5bd8a` | Pistacho |
| `vainilla-de-madagascar.svg` | `#f7f2e9` | `#e9dbc0` | Vainilla |

- [ ] **Step 5: Run test to verify it passes**

Run: `npm test`
Expected: PASS (all product tests green).

- [ ] **Step 6: Commit**

```bash
git add src/data/products.ts src/data/products.test.ts public/galletas/
git commit -m "feat: add product catalog with placeholder images"
```

---

### Task 4: Checkout request validation and session parameters

**Files:**
- Create: `src/lib/checkout.ts`
- Test: `src/lib/checkout.test.ts`

**Interfaces:**
- Consumes: `products`, `Product` from `@/data/products` (Task 3).
- Produces (used by Task 5):
  - `MAX_QUANTITY = 10`
  - `parseCheckoutRequest(body: unknown, catalog?: Product[]): { ok: true; product: Product; quantity: number } | { ok: false; error: string }`
  - `buildSessionParams(product: Product, quantity: number, origin: string)` → object with `mode`, `locale`, `line_items`, `success_url`, `cancel_url` as tested below.

- [ ] **Step 1: Write the failing tests**

Create `src/lib/checkout.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { products } from "@/data/products";
import {
  MAX_QUANTITY,
  buildSessionParams,
  parseCheckoutRequest,
} from "@/lib/checkout";

const valid = { slug: products[0].slug, quantity: 2 };

describe("parseCheckoutRequest", () => {
  it("accepts a valid request", () => {
    const result = parseCheckoutRequest(valid);
    expect(result).toEqual({ ok: true, product: products[0], quantity: 2 });
  });

  it.each([null, undefined, "text", 42, []])("rejects non-object body %p", (body) => {
    expect(parseCheckoutRequest(body).ok).toBe(false);
  });

  it("rejects a missing slug", () => {
    expect(parseCheckoutRequest({ quantity: 1 }).ok).toBe(false);
  });

  it("rejects an unknown slug", () => {
    const result = parseCheckoutRequest({ slug: "no-existe", quantity: 1 });
    expect(result).toEqual({ ok: false, error: "Producto no encontrado" });
  });

  it.each([0, -1, 1.5, "2", NaN, MAX_QUANTITY + 1])(
    "rejects invalid quantity %p",
    (quantity) => {
      const result = parseCheckoutRequest({ slug: valid.slug, quantity });
      expect(result).toEqual({ ok: false, error: "Cantidad no válida" });
    },
  );

  it("accepts the maximum quantity", () => {
    expect(
      parseCheckoutRequest({ slug: valid.slug, quantity: MAX_QUANTITY }).ok,
    ).toBe(true);
  });
});

describe("buildSessionParams", () => {
  it("builds a Stripe Checkout session in EUR with server-side price", () => {
    const product = products[0];
    const params = buildSessionParams(product, 3, "http://localhost:3000");

    expect(params.mode).toBe("payment");
    expect(params.locale).toBe("es");
    expect(params.line_items).toEqual([
      {
        price_data: {
          currency: "eur",
          product_data: { name: product.name, description: product.description },
          unit_amount: product.priceCents,
        },
        quantity: 3,
      },
    ]);
    expect(params.success_url).toBe("http://localhost:3000/gracias");
    expect(params.cancel_url).toBe("http://localhost:3000/cancelado");
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test`
Expected: FAIL — cannot resolve `@/lib/checkout`.

- [ ] **Step 3: Write the implementation**

Create `src/lib/checkout.ts`:

```ts
import { type Product, products } from "@/data/products";

export const MAX_QUANTITY = 10;

export type ParseResult =
  | { ok: true; product: Product; quantity: number }
  | { ok: false; error: string };

export function parseCheckoutRequest(
  body: unknown,
  catalog: Product[] = products,
): ParseResult {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { ok: false, error: "Petición no válida" };
  }
  const { slug, quantity } = body as Record<string, unknown>;

  const product = catalog.find((p) => p.slug === slug);
  if (!product) {
    return { ok: false, error: "Producto no encontrado" };
  }

  if (
    typeof quantity !== "number" ||
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    quantity > MAX_QUANTITY
  ) {
    return { ok: false, error: "Cantidad no válida" };
  }

  return { ok: true, product, quantity };
}

export function buildSessionParams(
  product: Product,
  quantity: number,
  origin: string,
) {
  return {
    mode: "payment" as const,
    locale: "es" as const,
    line_items: [
      {
        price_data: {
          currency: "eur",
          product_data: {
            name: product.name,
            description: product.description,
          },
          unit_amount: product.priceCents,
        },
        quantity,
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
git commit -m "feat: add checkout request validation and session params"
```

---

### Task 5: Stripe client and `POST /api/checkout` route

**Files:**
- Create: `src/app/api/checkout/route.ts`
- Test: `src/app/api/checkout/route.test.ts`
- Modify: `package.json` (adds `stripe` dependency)

**Interfaces:**
- Consumes: `parseCheckoutRequest`, `buildSessionParams` from `@/lib/checkout` (Task 4); `STRIPE_SECRET_KEY` env var.
- Produces: `POST /api/checkout` accepting JSON `{ slug: string, quantity: number }`, returning `200 { url }` or `400/500 { error }`. Used by the `BuyButton` in Task 8.

- [ ] **Step 1: Install Stripe**

```bash
npm install stripe
```

- [ ] **Step 2: Write the failing tests**

Create `src/app/api/checkout/route.test.ts`:

```ts
import { beforeEach, describe, expect, it, vi } from "vitest";
import { products } from "@/data/products";

const createSession = vi.fn();

vi.mock("stripe", () => ({
  default: class MockStripe {
    checkout = { sessions: { create: createSession } };
  },
}));

import { POST } from "@/app/api/checkout/route";

function request(body: unknown): Request {
  return new Request("http://localhost:3000/api/checkout", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "http://localhost:3000",
    },
    body: JSON.stringify(body),
  });
}

describe("POST /api/checkout", () => {
  beforeEach(() => {
    createSession.mockReset();
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_dummy");
  });

  it("returns the session URL for a valid request", async () => {
    createSession.mockResolvedValue({ url: "https://checkout.stripe.com/c/test" });

    const res = await POST(request({ slug: products[0].slug, quantity: 2 }));

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ url: "https://checkout.stripe.com/c/test" });
    expect(createSession).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: "payment",
        success_url: "http://localhost:3000/gracias",
      }),
    );
  });

  it("returns 400 for an unknown product", async () => {
    const res = await POST(request({ slug: "no-existe", quantity: 1 }));
    expect(res.status).toBe(400);
    expect(createSession).not.toHaveBeenCalled();
  });

  it("returns 400 for a body that is not JSON", async () => {
    const res = await POST(
      new Request("http://localhost:3000/api/checkout", {
        method: "POST",
        body: "not json",
      }),
    );
    expect(res.status).toBe(400);
  });

  it("returns 500 when Stripe fails", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    createSession.mockRejectedValue(new Error("stripe down"));
    const res = await POST(request({ slug: products[0].slug, quantity: 1 }));
    expect(res.status).toBe(500);
    expect((await res.json()).error).toBeTruthy();
    expect(errorSpy).toHaveBeenCalled();
    errorSpy.mockRestore();
  });

  it("returns 500 when the Stripe key is not configured", async () => {
    vi.stubEnv("STRIPE_SECRET_KEY", "");
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await POST(request({ slug: products[0].slug, quantity: 1 }));
    expect(res.status).toBe(500);
    expect(createSession).not.toHaveBeenCalled();
    expect(errorSpy).toHaveBeenCalled();
    errorSpy.mockRestore();
  });
});
```

- [ ] **Step 3: Run tests to verify they fail**

Run: `npm test`
Expected: FAIL — cannot resolve `@/app/api/checkout/route`.

- [ ] **Step 4: Write the implementation**

Create `src/app/api/checkout/route.ts`:

```ts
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
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `npm test`
Expected: PASS (all suites).

- [ ] **Step 6: Commit**

```bash
git add src/app/api/checkout/ package.json package-lock.json
git commit -m "feat: add Stripe Checkout API route"
```

---

### Task 6: Root layout, fonts, and design tokens

**Files:**
- Modify: `src/app/layout.tsx` (replace scaffold version)
- Modify: `src/app/globals.css` (replace scaffold version)
- Delete: scaffold home page decorations are replaced in Task 7; leave `src/app/page.tsx` alone for now

**Interfaces:**
- Consumes: scaffold from Task 1.
- Produces: design tokens available as Tailwind classes (`bg-porcelain`, `text-ink`, `text-caramel`, `border-line`, `font-display`, `font-body`) and a shared header/footer. All pages in Tasks 7–9 rely on these classes.

- [ ] **Step 1: Replace `src/app/globals.css`**

```css
@import "tailwindcss";

@theme {
  --color-porcelain: #fbfaf7;
  --color-ink: #221d18;
  --color-caramel: #96682e;
  --color-line: #e9e4db;
  --color-error: #9c3d2e;
  --font-display: var(--font-prata), serif;
  --font-body: var(--font-worksans), sans-serif;
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

- [ ] **Step 2: Replace `src/app/layout.tsx`**

```tsx
import type { Metadata } from "next";
import { Prata, Work_Sans } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const prata = Prata({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-prata",
});

const workSans = Work_Sans({
  subsets: ["latin"],
  variable: "--font-worksans",
});

export const metadata: Metadata = {
  title: "Lucena — Galletas artesanas hechas a mano",
  description:
    "Obrador artesano de galletas en Lucena. Ingredientes nobles, manos expertas y recetas de siempre.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className={`${prata.variable} ${workSans.variable}`}>
      <body className="bg-porcelain font-body text-ink antialiased">
        <header className="border-b border-line">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
            <Link href="/" className="font-display text-xl tracking-wide">
              Lucena
            </Link>
            <Link
              href="/#coleccion"
              className="text-sm text-ink/70 transition-colors hover:text-caramel"
            >
              La colección
            </Link>
          </div>
        </header>
        <main>{children}</main>
        <footer className="border-t border-line">
          <div className="mx-auto max-w-5xl px-6 py-10 text-sm text-ink/50">
            <p>Lucena — obrador artesano. Hecho a mano, en pequeñas tandas.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
```

- [ ] **Step 3: Verify**

Run: `npm run dev`, open `http://localhost:3000`.
Expected: page renders with the porcelain background, "Lucena" wordmark in the serif display font, and the footer. (The scaffold home content is still there — it is replaced in Task 7.)

Run: `npm test`
Expected: still PASS.

- [ ] **Step 4: Commit**

```bash
git add src/app/layout.tsx src/app/globals.css
git commit -m "feat: add layout, fonts, and design tokens"
```

---

### Task 7: Home page — hero, historia, product grid

**Files:**
- Create: `src/components/ProductCard.tsx`
- Modify: `src/app/page.tsx` (replace scaffold version entirely)

**Interfaces:**
- Consumes: `products`, `Product` (Task 3), `formatPriceEUR` (Task 2), tokens (Task 6).
- Produces: `ProductCard({ product }: { product: Product })` — also used stylistically as reference by Task 8. Home page links to `/galletas/[slug]` pages created in Task 8 (they 404 until then; that is expected).

- [ ] **Step 1: Create `src/components/ProductCard.tsx`**

```tsx
import Link from "next/link";
import type { Product } from "@/data/products";
import { formatPriceEUR } from "@/lib/format";

export function ProductCard({ product }: { product: Product }) {
  return (
    <Link
      href={`/galletas/${product.slug}`}
      className="group block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel"
    >
      <div className="overflow-hidden border border-line bg-white">
        {/* Plain <img>: placeholder SVGs don't need next/image optimization */}
        <img
          src={product.image}
          alt={product.name}
          className="aspect-square w-full transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </div>
      <div className="mt-4 flex items-baseline justify-between gap-4">
        <h3 className="font-display text-lg">{product.name}</h3>
        <p className="text-sm text-ink/60">{formatPriceEUR(product.priceCents)}</p>
      </div>
    </Link>
  );
}
```

If ESLint complains about `<img>` (`@next/next/no-img-element`), add on the line above the `<img>`: `{/* eslint-disable-next-line @next/next/no-img-element */}`.

- [ ] **Step 2: Replace `src/app/page.tsx`**

```tsx
import { products } from "@/data/products";
import { ProductCard } from "@/components/ProductCard";

export default function Home() {
  return (
    <>
      <section className="mx-auto max-w-5xl px-6 pb-20 pt-24 sm:pt-32">
        <p className="text-sm uppercase tracking-[0.25em] text-caramel">
          Obrador artesano · Lucena
        </p>
        <h1 className="mt-6 max-w-3xl font-display text-4xl leading-tight sm:text-6xl">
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
      </section>

      <section className="border-y border-line bg-white">
        <div className="mx-auto max-w-5xl px-6 py-20">
          <h2 className="font-display text-2xl sm:text-3xl">Nuestra historia</h2>
          <p className="mt-6 max-w-2xl leading-relaxed text-ink/70">
            Todo empezó en una cocina de Lucena, con un horno pequeño y una
            receta heredada. Hoy seguimos haciendo cada galleta igual que el
            primer día: a mano, en tandas pequeñas y con ingredientes que
            elegimos uno a uno. No sabemos hacerlas más rápido. Sabemos
            hacerlas mejor.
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
    </>
  );
}
```

- [ ] **Step 3: Verify**

Run: `npm run dev`, open `http://localhost:3000`.
Expected: hero, historia band, and a grid of 6 product cards with images and prices. Card links 404 for now (product pages arrive in Task 8).

Run: `npm run build`
Expected: build succeeds.

- [ ] **Step 4: Commit**

```bash
git add src/app/page.tsx src/components/ProductCard.tsx
git commit -m "feat: add home page with hero, story, and product grid"
```

---

### Task 8: Product detail page + BuyButton

**Files:**
- Create: `src/components/BuyButton.tsx`
- Create: `src/app/galletas/[slug]/page.tsx`

**Interfaces:**
- Consumes: `products` (Task 3), `formatPriceEUR` (Task 2), `MAX_QUANTITY` (Task 4), `POST /api/checkout` (Task 5), tokens (Task 6).
- Produces: `/galletas/[slug]` pages and `BuyButton({ slug }: { slug: string })`.

- [ ] **Step 1: Create `src/components/BuyButton.tsx`**

```tsx
"use client";

import { useState } from "react";
import { MAX_QUANTITY } from "@/lib/checkout";

export function BuyButton({ slug }: { slug: string }) {
  const [quantity, setQuantity] = useState(1);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");

  async function handleBuy() {
    setStatus("loading");
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug, quantity }),
      });
      const data: { url?: string } = await res.json();
      if (!res.ok || !data.url) throw new Error("checkout failed");
      window.location.assign(data.url);
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className="mt-8">
      <div className="flex items-center gap-6">
        <div className="flex items-center border border-line">
          <button
            type="button"
            aria-label="Reducir cantidad"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="px-4 py-3 text-lg hover:bg-line/50 focus-visible:outline-2 focus-visible:outline-caramel"
          >
            −
          </button>
          <span aria-live="polite" className="w-10 text-center tabular-nums">
            {quantity}
          </span>
          <button
            type="button"
            aria-label="Aumentar cantidad"
            onClick={() => setQuantity((q) => Math.min(MAX_QUANTITY, q + 1))}
            className="px-4 py-3 text-lg hover:bg-line/50 focus-visible:outline-2 focus-visible:outline-caramel"
          >
            +
          </button>
        </div>
        <button
          type="button"
          onClick={handleBuy}
          disabled={status === "loading"}
          className="flex-1 border border-ink bg-ink px-8 py-3 text-sm uppercase tracking-widest text-porcelain transition-colors hover:bg-caramel hover:border-caramel disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel sm:flex-none"
        >
          {status === "loading" ? "Un momento…" : "Comprar"}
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

- [ ] **Step 2: Create `src/app/galletas/[slug]/page.tsx`**

```tsx
import { notFound } from "next/navigation";
import { products } from "@/data/products";
import { formatPriceEUR } from "@/lib/format";
import { BuyButton } from "@/components/BuyButton";

export function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }));
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = products.find((p) => p.slug === slug);
  if (!product) notFound();

  return (
    <article className="mx-auto grid max-w-5xl grid-cols-1 gap-12 px-6 py-16 sm:py-24 md:grid-cols-2">
      <div className="border border-line bg-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.image}
          alt={product.name}
          className="aspect-square w-full"
        />
      </div>
      <div className="flex flex-col justify-center">
        <p className="text-sm uppercase tracking-[0.25em] text-caramel">
          Caja de doce galletas
        </p>
        <h1 className="mt-4 font-display text-3xl sm:text-4xl">
          {product.name}
        </h1>
        <p className="mt-6 leading-relaxed text-ink/70">{product.description}</p>
        <p className="mt-8 font-display text-2xl">
          {formatPriceEUR(product.priceCents)}
        </p>
        <BuyButton slug={product.slug} />
        <p className="mt-6 text-xs text-ink/40">
          Pago seguro gestionado por Stripe. Prototipo en modo de pruebas: no
          se realizará ningún cargo real.
        </p>
      </div>
    </article>
  );
}
```

- [ ] **Step 3: Verify**

Run: `npm run dev`, open `http://localhost:3000/galletas/pistacho`.
Expected: product page with image, description, price, quantity stepper, and Comprar button. Clicking Comprar without a Stripe key configured shows the Spanish error message under the button.

Open `http://localhost:3000/galletas/no-existe`.
Expected: 404 page.

Run: `npm run build`
Expected: build succeeds; the 6 product pages are statically generated.

- [ ] **Step 4: Commit**

```bash
git add src/components/BuyButton.tsx src/app/galletas/
git commit -m "feat: add product detail page with buy button"
```

---

### Task 9: Gracias and Cancelado pages

**Files:**
- Create: `src/app/gracias/page.tsx`
- Create: `src/app/cancelado/page.tsx`

**Interfaces:**
- Consumes: tokens (Task 6). Stripe redirects here via the URLs set in Task 4.
- Produces: `/gracias` and `/cancelado` routes.

- [ ] **Step 1: Create `src/app/gracias/page.tsx`**

```tsx
import Link from "next/link";

export default function Gracias() {
  return (
    <section className="mx-auto max-w-2xl px-6 py-32 text-center">
      <p className="text-sm uppercase tracking-[0.25em] text-caramel">
        Pedido recibido
      </p>
      <h1 className="mt-6 font-display text-4xl">Gracias.</h1>
      <p className="mt-6 leading-relaxed text-ink/70">
        Tu pedido ya está en el obrador. Recibirás un correo de confirmación
        de Stripe con los detalles.
      </p>
      <Link
        href="/"
        className="mt-10 inline-block border border-ink px-8 py-3 text-sm uppercase tracking-widest transition-colors hover:bg-ink hover:text-porcelain focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel"
      >
        Volver a la tienda
      </Link>
    </section>
  );
}
```

- [ ] **Step 2: Create `src/app/cancelado/page.tsx`**

```tsx
import Link from "next/link";

export default function Cancelado() {
  return (
    <section className="mx-auto max-w-2xl px-6 py-32 text-center">
      <h1 className="font-display text-4xl">Pago cancelado</h1>
      <p className="mt-6 leading-relaxed text-ink/70">
        No se ha realizado ningún cargo. Tus galletas te seguirán esperando.
      </p>
      <Link
        href="/"
        className="mt-10 inline-block border border-ink px-8 py-3 text-sm uppercase tracking-widest transition-colors hover:bg-ink hover:text-porcelain focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel"
      >
        Volver a la tienda
      </Link>
    </section>
  );
}
```

- [ ] **Step 3: Verify**

Run: `npm run dev`, open `http://localhost:3000/gracias` and `http://localhost:3000/cancelado`.
Expected: both pages render centered with the site header/footer.

- [ ] **Step 4: Commit**

```bash
git add src/app/gracias/ src/app/cancelado/
git commit -m "feat: add thank-you and cancelled pages"
```

---

### Task 10: End-to-end walkthrough with Stripe test mode + design polish

**Files:**
- Create: `.env.local` (NOT committed — verify it stays out of `git status`)
- Modify: any page/component files that need visual polish

**Interfaces:**
- Consumes: everything above.
- Produces: a verified working purchase flow and the final visual pass.

- [ ] **Step 1: Configure the Stripe test key**

Get the test secret key from https://dashboard.stripe.com → toggle **Test mode** → Developers → API keys → copy the `sk_test_…` secret key. (The Stripe MCP plugin connected to this session may also be able to retrieve account info; the dashboard route always works.)

Create `.env.local`:

```bash
STRIPE_SECRET_KEY=sk_test_<real_test_key_here>
```

Run: `git status`
Expected: `.env.local` does NOT appear (it is git-ignored).

- [ ] **Step 2: Walk the purchase flow**

Run: `npm run dev`, open `http://localhost:3000`, then:

1. Click a product → product page loads.
2. Set quantity 2 → **Comprar** → Stripe's hosted checkout opens in Spanish, showing the product name and `2 ×` the correct EUR price.
3. Pay with test card `4242 4242 4242 4242`, any future expiry, any CVC, any name/email.
4. Expected: redirect to `/gracias`.
5. Repeat, but click Stripe's back arrow instead of paying. Expected: redirect to `/cancelado`.
6. Verify the payment appears at https://dashboard.stripe.com/test/payments.

- [ ] **Step 3: Verify the API rejects bad input**

```bash
curl -s -o /dev/null -w "%{http_code}\n" -X POST http://localhost:3000/api/checkout \
  -H "content-type: application/json" -d '{"slug":"no-existe","quantity":1}'
```

Expected output: `400`

- [ ] **Step 4: Design polish pass**

Use the frontend-design skill's principles for a final pass. Check at 375px and 1440px widths (screenshots if a browser tool is available):

- Spacing rhythm consistent (section paddings, grid gaps).
- Focus states visible on every interactive element (tab through the page).
- Hover transitions subtle; `prefers-reduced-motion` respected (already in globals.css).
- Typography hierarchy clear: display serif only for headings/brand/prices.
- No horizontal scroll on mobile.

Fix anything that fails; keep changes token-based (no new colors/fonts).

- [ ] **Step 5: Run the full test suite and build**

Run: `npm test && npm run build`
Expected: all tests PASS, build succeeds.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "polish: final design pass after end-to-end verification"
```
