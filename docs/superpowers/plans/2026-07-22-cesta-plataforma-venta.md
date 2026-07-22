# Cesta, Plataforma de Contenido & Listo-para-Vender Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Basket-first purchasing with a warm burdeos palette (Phase A), a git-backed Keystatic admin making every product/category/page/text editable by a non-engineer (Phase B), and the production gaps closed — shipping, availability, legal, IVA, images, SEO (Phase C).

**Architecture:** Phase A adds pure basket logic + React context over the existing checkout (new `{lines}` body shape). Phase B moves all content from code into `content/` files read by a typed build-time loader, with Keystatic providing the admin; routes become content-driven (`/[slug]` category-or-page, `/[slug]/[producto]`). Phase C extends the pure session builders (shipping/pickup), enforces availability server-side, and generates SEO artifacts from content. Everything stays statically pre-rendered; prices and validation stay server-side only.

**Tech Stack:** Existing (Next.js 16, TypeScript, Tailwind v4, Stripe, Vitest) + `@keystatic/core` / `@keystatic/next` (Phase B) + `@vercel/analytics` (Phase C).

**Specs:** `docs/superpowers/specs/2026-07-22-cesta-burdeos-design.md` (A), `docs/superpowers/specs/2026-07-22-plataforma-contenido-design.md` (B, C).

## Global Constraints

- All user-facing copy Spanish; code/comments/docs English. Spanish admin labels in Keystatic.
- Tokens after Phase A1: porcelain `#fbfaf7`, ink `#221d18`, caramel `#96682e`, line `#e9e4db`, error `#9c3d2e`, **burdeos `#6f2434`** (laurel removed from the theme; greens live only inside SVG artwork). `bg-white` sanctioned. Contrast: porcelain-on-burdeos AND burdeos-on-porcelain ≥ 4.5:1 (verify; darken burdeos if needed and record).
- Prices integer cents, IVA-inclusive, server-side only — the client never sends a price. `ESTUCHE_SIZE = 12` stays a code constant; the estuche price moves to content (Phase B).
- Spanish error strings: existing ones unchanged; new: `"Cesta no válida"` (bad lines shape), `"Producto no disponible"` (Phase C2).
- API compatibility: `{ slug, quantity }` and `{ estuche }` body shapes keep working with their existing tests, all three shapes forever validated server-side.
- Static-first: no runtime CMS calls; content is read at build/dev time only. Reserved slugs content may not use: `estuche`, `cesta`, `gracias`, `cancelado`, `keystatic`, `api`.
- TDD for all logic. Visual work verified via build + curl. **Autonomous execution note:** never kill processes you didn't start — a dev server usually already runs on port 3000 and hot-reloads your changes; reuse it. If a needed command is permission-denied, find another route or record the item as postponed in your report rather than blocking.
- Commit after every task.

---

## Phase A — Cesta + burdeos

### Task A1: Burdeos palette swap

**Files:**
- Modify: `src/app/globals.css` (replace `--color-laurel: #42503c;` with `--color-burdeos: #6f2434;`)
- Modify: every file using a `laurel` utility class: `src/components/ProductCard.tsx`, `src/components/EstucheBuilder.tsx`, `src/components/BuyButton.tsx`, `src/app/page.tsx`, `src/app/layout.tsx`, `src/app/galletas/[slug]/page.tsx`, `src/app/estuche/page.tsx`
- Modify: `src/app/opengraph-image.tsx` (divider `#42503c` → `#6f2434`)

**Interfaces:** Produces the `burdeos` token classes (`text-burdeos`, `bg-burdeos`, `border-burdeos`, `enabled:hover:bg-burdeos`, etc.) used by all later UI tasks. No `laurel` classes may remain.

- [ ] **Step 1: Contrast check.** Compute contrast of `#6f2434` vs `#fbfaf7` (both directions ≥ 4.5:1 — `#6f2434` is dark enough that both pass ≈ 8:1; verify with a quick script or trusted calculator; if either fails, darken and record the final hex in this plan).
- [ ] **Step 2: Token swap.** In `globals.css` `@theme`, replace the laurel line with `--color-burdeos: #6f2434;`.
- [ ] **Step 3: Class sweep.** `grep -rn "laurel" src/` and replace every occurrence with the `burdeos` equivalent (same prefix/opacity: `text-laurel` → `text-burdeos`, `border-laurel/40` → `border-burdeos/40`, `bg-laurel` → `bg-burdeos`, hover/focus variants likewise). In `opengraph-image.tsx` change the hex `#42503c` → `#6f2434`. After the sweep `grep -rn "laurel" src/` must return nothing.
- [ ] **Step 4: Verify.** `npm test` (56/56) and `npm run build` succeed; curl `/` contains `burdeos`-styled markup (check one chip class in the HTML).
- [ ] **Step 5: Commit.** `git add -A && git commit -m "feat: burdeos palette replaces laurel"`

### Task A2: Basket pure logic

**Files:**
- Create: `src/lib/cesta.ts`
- Test: `src/lib/cesta.test.ts`

**Interfaces:**
- Consumes: `MAX_QUANTITY` from `@/lib/checkout`; `type Product` + `products` + `ESTUCHE_PRICE_CENTS` from `@/data/products`.
- Produces (used by A3-A6): the types and functions below, exactly.

- [ ] **Step 1: Write the failing tests** — create `src/lib/cesta.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { ESTUCHE_PRICE_CENTS, products } from "@/data/products";
import { MAX_QUANTITY } from "@/lib/checkout";
import {
  addEstuche,
  addProduct,
  countItems,
  emptyCesta,
  parseStoredCesta,
  removeLine,
  setQuantity,
  totalCents,
} from "@/lib/cesta";

const slugA = products[0].slug;
const slugB = products[1].slug;
const mix = { [slugA]: 12 };

describe("cesta logic", () => {
  it("starts empty", () => {
    expect(emptyCesta()).toEqual({ v: 1, lines: [] });
    expect(countItems(emptyCesta())).toBe(0);
  });

  it("adds a product line", () => {
    const c = addProduct(emptyCesta(), slugA, 2);
    expect(c.lines).toEqual([{ kind: "producto", slug: slugA, quantity: 2 }]);
    expect(countItems(c)).toBe(2);
  });

  it("merges same-slug additions and caps at MAX_QUANTITY", () => {
    let c = addProduct(emptyCesta(), slugA, 6);
    c = addProduct(c, slugA, 6);
    expect(c.lines).toEqual([
      { kind: "producto", slug: slugA, quantity: MAX_QUANTITY },
    ]);
  });

  it("keeps different slugs as separate lines", () => {
    const c = addProduct(addProduct(emptyCesta(), slugA, 1), slugB, 3);
    expect(c.lines).toHaveLength(2);
    expect(countItems(c)).toBe(4);
  });

  it("never merges estuches and counts each as one box", () => {
    const c = addEstuche(addEstuche(emptyCesta(), mix), mix);
    expect(c.lines).toHaveLength(2);
    expect(countItems(c)).toBe(2);
  });

  it("removes a line by index and ignores bad indices", () => {
    const c = addProduct(emptyCesta(), slugA, 1);
    expect(removeLine(c, 0).lines).toEqual([]);
    expect(removeLine(c, 5)).toEqual(c);
    expect(removeLine(c, -1)).toEqual(c);
  });

  it("sets quantity within 1..MAX_QUANTITY and ignores estuche/bad targets", () => {
    let c = addProduct(emptyCesta(), slugA, 2);
    expect(setQuantity(c, 0, 5).lines[0]).toEqual({
      kind: "producto",
      slug: slugA,
      quantity: 5,
    });
    expect(setQuantity(c, 0, 0)).toEqual(c);
    expect(setQuantity(c, 0, MAX_QUANTITY + 1)).toEqual(c);
    const e = addEstuche(emptyCesta(), mix);
    expect(setQuantity(e, 0, 3)).toEqual(e);
  });

  it("totals products by catalog price and estuches at the fixed price", () => {
    let c = addProduct(emptyCesta(), slugA, 2);
    c = addEstuche(c, mix);
    expect(totalCents(c, products)).toBe(
      products[0].priceCents * 2 + ESTUCHE_PRICE_CENTS,
    );
  });

  it("parses stored JSON and resets anything invalid", () => {
    const good = JSON.stringify(addProduct(emptyCesta(), slugA, 2));
    expect(parseStoredCesta(good).lines).toHaveLength(1);
    for (const bad of [null, "nonsense", "{}", '{"v":9,"lines":[]}', '{"v":1,"lines":[{"kind":"x"}]}']) {
      expect(parseStoredCesta(bad as string | null)).toEqual(emptyCesta());
    }
  });
});
```

- [ ] **Step 2: RED.** `npm test` — fails: cannot resolve `@/lib/cesta`.
- [ ] **Step 3: Implement** — create `src/lib/cesta.ts`:

```ts
import { ESTUCHE_PRICE_CENTS, type Product } from "@/data/products";
import { MAX_QUANTITY } from "@/lib/checkout";

export type CestaLine =
  | { kind: "producto"; slug: string; quantity: number }
  | { kind: "estuche"; mix: Record<string, number> };

export type Cesta = { v: 1; lines: CestaLine[] };

export function emptyCesta(): Cesta {
  return { v: 1, lines: [] };
}

export function addProduct(cesta: Cesta, slug: string, quantity: number): Cesta {
  const existing = cesta.lines.findIndex(
    (l) => l.kind === "producto" && l.slug === slug,
  );
  if (existing >= 0) {
    const line = cesta.lines[existing] as Extract<CestaLine, { kind: "producto" }>;
    const merged = Math.min(MAX_QUANTITY, line.quantity + quantity);
    const lines = [...cesta.lines];
    lines[existing] = { ...line, quantity: merged };
    return { v: 1, lines };
  }
  return {
    v: 1,
    lines: [
      ...cesta.lines,
      { kind: "producto", slug, quantity: Math.min(MAX_QUANTITY, quantity) },
    ],
  };
}

export function addEstuche(cesta: Cesta, mix: Record<string, number>): Cesta {
  return { v: 1, lines: [...cesta.lines, { kind: "estuche", mix }] };
}

export function removeLine(cesta: Cesta, index: number): Cesta {
  if (index < 0 || index >= cesta.lines.length) return cesta;
  return { v: 1, lines: cesta.lines.filter((_, i) => i !== index) };
}

export function setQuantity(cesta: Cesta, index: number, quantity: number): Cesta {
  const line = cesta.lines[index];
  if (!line || line.kind !== "producto") return cesta;
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
    return cesta;
  }
  const lines = [...cesta.lines];
  lines[index] = { ...line, quantity };
  return { v: 1, lines };
}

export function countItems(cesta: Cesta): number {
  return cesta.lines.reduce(
    (sum, l) => sum + (l.kind === "producto" ? l.quantity : 1),
    0,
  );
}

export function totalCents(cesta: Cesta, catalog: Product[]): number {
  return cesta.lines.reduce((sum, l) => {
    if (l.kind === "estuche") return sum + ESTUCHE_PRICE_CENTS;
    const product = catalog.find((p) => p.slug === l.slug);
    return product ? sum + product.priceCents * l.quantity : sum;
  }, 0);
}

export function parseStoredCesta(raw: string | null): Cesta {
  if (!raw) return emptyCesta();
  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      (parsed as { v?: unknown }).v !== 1 ||
      !Array.isArray((parsed as { lines?: unknown }).lines)
    ) {
      return emptyCesta();
    }
    const lines = (parsed as { lines: unknown[] }).lines.filter(
      (l): l is CestaLine => {
        if (typeof l !== "object" || l === null) return false;
        const line = l as Record<string, unknown>;
        if (line.kind === "producto") {
          return (
            typeof line.slug === "string" &&
            typeof line.quantity === "number" &&
            Number.isInteger(line.quantity) &&
            line.quantity >= 1 &&
            line.quantity <= MAX_QUANTITY
          );
        }
        if (line.kind === "estuche") {
          return (
            typeof line.mix === "object" &&
            line.mix !== null &&
            !Array.isArray(line.mix)
          );
        }
        return false;
      },
    );
    if (lines.length !== (parsed as { lines: unknown[] }).lines.length) {
      return emptyCesta();
    }
    return { v: 1, lines };
  } catch {
    return emptyCesta();
  }
}
```

- [ ] **Step 4: GREEN.** `npm test` — all pass.
- [ ] **Step 5: Commit.** `git add src/lib/cesta.ts src/lib/cesta.test.ts && git commit -m "feat: add basket pure logic"`

### Task A3: Checkout `{lines}` body shape

**Files:**
- Modify: `src/lib/checkout.ts`, `src/lib/checkout.test.ts`
- Modify: `src/app/api/checkout/route.ts`, `src/app/api/checkout/route.test.ts`

**Interfaces:**
- Consumes: existing parse/build functions; `CestaLine` from `@/lib/cesta`.
- Produces: `MAX_LINES = 20`; `parseLinesRequest(body, catalog?)` → `{ ok: true; lineItems: LineItemsResult } | { ok: false; error }` where the ok-branch carries ready-to-use Stripe line items; `buildLinesSessionParams(lineItems, origin)` → same session shape with N line items. Route accepts `{ lines: CestaLine[] }`.

- [ ] **Step 1: Failing tests.** Append to `src/lib/checkout.test.ts` (extend imports with `MAX_LINES, buildLinesSessionParams, parseLinesRequest`):

```ts
describe("parseLinesRequest", () => {
  const productLine = { kind: "producto", slug: products[0].slug, quantity: 2 };
  const estucheLine = { kind: "estuche", mix: { [products[1].slug]: 12 } };

  it("accepts a mixed basket and produces one line item per line", () => {
    const result = parseLinesRequest({ lines: [productLine, estucheLine] });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.lineItems).toHaveLength(2);
      expect(result.lineItems[0].price_data.unit_amount).toBe(
        products[0].priceCents,
      );
      expect(result.lineItems[0].quantity).toBe(2);
      expect(result.lineItems[1].price_data.unit_amount).toBe(
        ESTUCHE_PRICE_CENTS,
      );
    }
  });

  it.each([
    null,
    {},
    { lines: "x" },
    { lines: [] },
    { lines: [{ kind: "otro" }] },
  ])("rejects structural failure %p with Cesta no válida", (body) => {
    const result = parseLinesRequest(body);
    expect(result).toEqual({ ok: false, error: "Cesta no válida" });
  });

  it("rejects more than MAX_LINES lines", () => {
    const lines = Array.from({ length: MAX_LINES + 1 }, () => productLine);
    expect(parseLinesRequest({ lines })).toEqual({
      ok: false,
      error: "Cesta no válida",
    });
  });

  it("propagates per-line validation errors", () => {
    expect(
      parseLinesRequest({ lines: [{ kind: "producto", slug: "no-existe", quantity: 1 }] }),
    ).toEqual({ ok: false, error: "Producto no encontrado" });
    expect(
      parseLinesRequest({ lines: [{ kind: "estuche", mix: { [products[0].slug]: 5 } }] }),
    ).toEqual({ ok: false, error: "Estuche no válido" });
  });
});

describe("buildLinesSessionParams", () => {
  it("builds a session with all line items and standard fields", () => {
    const parsed = parseLinesRequest({
      lines: [
        { kind: "producto", slug: products[0].slug, quantity: 1 },
        { kind: "estuche", mix: { [products[1].slug]: 12 } },
      ],
    });
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      const params = buildLinesSessionParams(parsed.lineItems, "http://localhost:3000");
      expect(params.mode).toBe("payment");
      expect(params.locale).toBe("es");
      expect(params.line_items).toHaveLength(2);
      expect(params.success_url).toBe("http://localhost:3000/gracias");
      expect(params.cancel_url).toBe("http://localhost:3000/cancelado");
    }
  });
});
```

And to `src/app/api/checkout/route.test.ts`:

```ts
  it("returns the session URL for a valid lines body", async () => {
    createSession.mockResolvedValue({ url: "https://checkout.stripe.com/c/lines" });
    const res = await POST(
      request({ lines: [{ kind: "producto", slug: products[0].slug, quantity: 2 }] }),
    );
    expect(res.status).toBe(200);
    expect(createSession).toHaveBeenCalledWith(
      expect.objectContaining({ line_items: [expect.objectContaining({ quantity: 2 })] }),
    );
  });

  it("returns 400 for an empty lines body", async () => {
    const res = await POST(request({ lines: [] }));
    expect(res.status).toBe(400);
    expect(createSession).not.toHaveBeenCalled();
  });
```

- [ ] **Step 2: RED.** `npm test` — new tests fail (functions not exported; route 400s the valid lines body).
- [ ] **Step 3: Implement.** In `src/lib/checkout.ts` append (import `type CestaLine` from `@/lib/cesta` is NOT allowed — cesta imports checkout; avoid the cycle by validating structurally):

```ts
export const MAX_LINES = 20;

type LineItem = {
  price_data: {
    currency: string;
    product_data: { name: string; description: string };
    unit_amount: number;
  };
  quantity: number;
};

export type LinesParseResult =
  | { ok: true; lineItems: LineItem[] }
  | { ok: false; error: string };

export function parseLinesRequest(
  body: unknown,
  catalog: Product[] = products,
): LinesParseResult {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { ok: false, error: "Cesta no válida" };
  }
  const { lines } = body as Record<string, unknown>;
  if (!Array.isArray(lines) || lines.length < 1 || lines.length > MAX_LINES) {
    return { ok: false, error: "Cesta no válida" };
  }

  const lineItems: LineItem[] = [];
  for (const raw of lines) {
    if (typeof raw !== "object" || raw === null) {
      return { ok: false, error: "Cesta no válida" };
    }
    const line = raw as Record<string, unknown>;
    if (line.kind === "producto") {
      const parsed = parseCheckoutRequest(
        { slug: line.slug, quantity: line.quantity },
        catalog,
      );
      if (!parsed.ok) return parsed;
      lineItems.push({
        price_data: {
          currency: "eur",
          product_data: {
            name: parsed.product.name,
            description: parsed.product.description,
          },
          unit_amount: parsed.product.priceCents,
        },
        quantity: parsed.quantity,
      });
    } else if (line.kind === "estuche") {
      const parsed = parseEstucheRequest({ estuche: line.mix }, catalog);
      if (!parsed.ok) return parsed;
      lineItems.push(
        buildEstucheSessionParams(parsed.selections, "unused").line_items[0],
      );
    } else {
      return { ok: false, error: "Cesta no válida" };
    }
  }
  return { ok: true, lineItems };
}

export function buildLinesSessionParams(lineItems: LineItem[], origin: string) {
  return {
    mode: "payment" as const,
    locale: "es" as const,
    line_items: lineItems,
    success_url: `${origin}/gracias`,
    cancel_url: `${origin}/cancelado`,
  };
}
```

In the route, extend the dispatch: before the estuche branch add a `"lines" in body` branch calling `parseLinesRequest` then `buildLinesSessionParams(parsed.lineItems, origin)`; imports gain both names.

- [ ] **Step 4: GREEN.** `npm test` — all pass (including the five original route behaviors).
- [ ] **Step 5: Commit.** `git add src/lib/checkout.ts src/lib/checkout.test.ts src/app/api/checkout/ && git commit -m "feat: accept basket lines in checkout"`

### Task A4: CestaProvider, header counter, slide-over panel

**Files:**
- Create: `src/components/CestaProvider.tsx` (context: `cesta`, `panelOpen`, actions `addProductToCesta`, `addEstucheToCesta`, `removeLineAt`, `setQuantityAt`, `clearCesta`, `openPanel`, `closePanel`; localStorage key `lucena-cesta` via `parseStoredCesta`, persisted on every change; `"use client"`)
- Create: `src/components/CestaPanel.tsx` (fixed right-side panel, `role="dialog"` `aria-label="Cesta"`, lines with names via catalog lookup, total via `totalCents` + `formatPriceEUR`, "Finalizar compra" button POSTing `{ lines }` to `/api/checkout` with the BuyButton error pattern, link to `/cesta`, close button `aria-label="Cerrar cesta"`)
- Create: `src/components/CestaHeaderLink.tsx` (`"use client"`, button "Cesta (n)" using `countItems`, opens the panel; hidden count when 0 is fine but the entry always renders)
- Modify: `src/app/layout.tsx` (wrap `{children}` region with `<CestaProvider>`, add `<CestaHeaderLink />` to the nav, render `<CestaPanel />` inside the provider)

**Interfaces:** consumes A2's functions verbatim; produces the context hook `useCesta()` used by A5/A6. Client bundle may import catalog data (public info) for names/prices display.

Implementation note (hydration): read localStorage inside a `useEffect` after mount (state starts empty, then hydrates) to avoid SSR mismatch; persist inside a second effect watching `cesta`.

- [ ] **Step 1: Implement the three components + layout wiring** (this is UI wiring over tested logic; no new unit tests — A2/A3 carry the logic coverage). Panel/CTA classes follow existing patterns: `bg-white` panel, `border-line`, ink CTA with `enabled:hover:bg-burdeos`, `focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel` everywhere interactive; Spanish strings: "Cesta", "Tu cesta está vacía.", "Finalizar compra", "Ver la cesta", "Cerrar cesta", "Un momento…", the standard payment-error line.
- [ ] **Step 2: Verify.** `npm test` green; `npm run build` succeeds; dev server: `/` HTML contains `Cesta`.
- [ ] **Step 3: Commit.** `git add src/components/Cesta* src/app/layout.tsx && git commit -m "feat: basket state, header entry, and slide-over panel"`

### Task A5: `/cesta` page + buttons become add-to-basket

**Files:**
- Create: `src/app/cesta/page.tsx` (server shell with metadata title "Tu cesta — Lucena") + `src/components/CestaPage.tsx` (`"use client"`: full line list — product lines with −/+ steppers via `setQuantityAt` and remove buttons `aria-label="Quitar de la cesta"`; estuche lines listing their mix read-only with remove; total + "IVA incluido" placement comes in C1; "Finalizar compra" same POST; empty state: "Tu cesta está vacía." + link "Ver la colección" to `/#coleccion`)
- Modify: `src/components/BuyButton.tsx` → button text "Añadir a la cesta"; on click call `addProductToCesta(slug, quantity)` + `openPanel()`, reset stepper to 1; the fetch/redirect code moves out (checkout now happens from panel/cesta page); keep stepper + disabled states.
- Modify: `src/components/EstucheBuilder.tsx` → CTA text "Añadir el estuche"; on click `addEstucheToCesta(counts-filtered)` + `openPanel()` + reset counts to empty; remove the fetch/redirect from the builder.

**Interfaces:** consumes `useCesta()` from A4. After this task nothing in the UI POSTs `{slug,quantity}` or `{estuche}` directly — only `{lines}` from panel/cesta page.

- [ ] **Step 1: Implement** the page + modify both components as above.
- [ ] **Step 2: Verify.** `npm test`; `npm run build` (route `/cesta` present); dev server: `/cesta` returns 200 with "Tu cesta está vacía." in the HTML (SSR empty state).
- [ ] **Step 3: Commit.** `git add src/app/cesta src/components/ && git commit -m "feat: cesta page and add-to-basket flow"`

### Task A6: Clear after payment + Phase A verification

**Files:**
- Create: `src/components/ClearCestaOnMount.tsx` (`"use client"`; `useEffect` calling `clearCesta()` once)
- Modify: `src/app/gracias/page.tsx` (render it)

- [ ] **Step 1: Implement** the component + mount it in gracias.
- [ ] **Step 2: Phase A verification.** `npm test` green; `npm run build`; dev server flow checks: POST `{lines: [...]}` valid → 200 + Stripe URL (test key configured); `{lines: []}` → 400; old shapes still 200/400 per their tests; `/`, `/cesta`, `/estuche`, product page → 200. Grep: no `laurel` in `src/`.
- [ ] **Step 3: Commit.** `git add -A && git commit -m "feat: clear basket after payment"`

---

## Phase B — Content platform (Keystatic)

### Task B1: Keystatic install, compatibility gate, config, admin routes

**Files:**
- Create: `keystatic.config.ts` (repo root), `src/app/keystatic/[[...params]]/page.tsx`, `src/app/api/keystatic/[...params]/route.ts`
- Modify: `package.json` (deps `@keystatic/core`, `@keystatic/next`)

**HARD GATE:** after install, run `npm run build`. If `@keystatic/next` is incompatible with the installed Next 16 (build/import errors you cannot resolve by reading the error), STOP and report BLOCKED — the controller decides the fallback. Do not hack around it.

- [ ] **Step 1: Install.** `npm install @keystatic/core @keystatic/next`
- [ ] **Step 2: Create `keystatic.config.ts`** — storage `{ kind: "local" }` (GitHub mode is a deploy-time change, documented in README later), `ui: { brand: { name: "Lucena" } }`, with these collections/singletons (Spanish labels; field kinds per Keystatic docs — adjust API details to the installed version if signatures moved, keeping the model identical):

```ts
import { collection, config, fields, singleton } from "@keystatic/core";

export default config({
  storage: { kind: "local" },
  ui: { brand: { name: "Lucena" } },
  collections: {
    categorias: collection({
      label: "Categorías",
      slugField: "nombre",
      path: "content/categorias/*",
      schema: {
        nombre: fields.slug({ name: { label: "Nombre" } }),
        descripcion: fields.text({ label: "Descripción", multiline: true }),
        orden: fields.integer({ label: "Orden en el menú", defaultValue: 1 }),
        mostrarEnMenu: fields.checkbox({ label: "Mostrar en el menú", defaultValue: true }),
      },
    }),
    productos: collection({
      label: "Productos",
      slugField: "nombre",
      path: "content/productos/*",
      schema: {
        nombre: fields.slug({ name: { label: "Nombre" } }),
        categoria: fields.relationship({ label: "Categoría", collection: "categorias", validation: { isRequired: true } }),
        descripcion: fields.text({ label: "Descripción", multiline: true }),
        sensorial: fields.text({ label: "Frase sensorial" }),
        notas: fields.array(fields.text({ label: "Nota" }), {
          label: "Notas de cata (exactamente 3)",
          itemLabel: (props) => props.value,
          validation: { length: { min: 3, max: 3 } },
        }),
        ingredientes: fields.array(fields.text({ label: "Ingrediente" }), {
          label: "Ingredientes con nombre propio (2-3)",
          itemLabel: (props) => props.value,
          validation: { length: { min: 2, max: 3 } },
        }),
        precioCents: fields.integer({ label: "Precio (céntimos, IVA incluido)", validation: { min: 1 } }),
        imagen: fields.image({ label: "Imagen", directory: "public/images/productos", publicPath: "/images/productos/" }),
        disponible: fields.checkbox({ label: "Disponible", defaultValue: true }),
        formato: fields.text({ label: "Formato (texto sobre el nombre)", defaultValue: "Caja de doce galletas" }),
      },
    }),
    paginas: collection({
      label: "Páginas",
      slugField: "titulo",
      path: "content/paginas/*",
      schema: {
        titulo: fields.slug({ name: { label: "Título" } }),
        mostrarEnMenu: fields.checkbox({ label: "Mostrar en el menú", defaultValue: false }),
        contenido: fields.document({
          label: "Contenido",
          formatting: true,
          links: true,
          images: { directory: "public/images/paginas", publicPath: "/images/paginas/" },
        }),
      },
    }),
  },
  singletons: {
    inicio: singleton({
      label: "Página de inicio",
      path: "content/inicio",
      schema: {
        eyebrow: fields.text({ label: "Texto sobre el titular" }),
        titular: fields.text({ label: "Titular" }),
        subtitular: fields.text({ label: "Subtitular", multiline: true }),
        claim: fields.text({ label: "Línea de claims" }),
        historiaTitulo: fields.text({ label: "Historia — título" }),
        historiaTexto: fields.text({ label: "Historia — texto", multiline: true }),
        cita: fields.text({ label: "Cita de la artesana", multiline: true }),
      },
    }),
    estuche: singleton({
      label: "El estuche",
      path: "content/estuche",
      schema: {
        titulo: fields.text({ label: "Título" }),
        intro: fields.text({ label: "Introducción", multiline: true }),
        precioCents: fields.integer({ label: "Precio (céntimos, IVA incluido)", validation: { min: 1 } }),
      },
    }),
    resultado: singleton({
      label: "Gracias / Cancelado",
      path: "content/resultado",
      schema: {
        graciasTitulo: fields.text({ label: "Gracias — título" }),
        graciasTexto: fields.text({ label: "Gracias — texto", multiline: true }),
        canceladoTitulo: fields.text({ label: "Cancelado — título" }),
        canceladoTexto: fields.text({ label: "Cancelado — texto", multiline: true }),
      },
    }),
    ajustes: singleton({
      label: "Ajustes",
      path: "content/ajustes",
      schema: {
        marca: fields.text({ label: "Nombre de la marca" }),
        pieDePagina: fields.text({ label: "Texto del pie de página" }),
        whatsapp: fields.text({ label: "Enlace de WhatsApp" }),
        instagram: fields.text({ label: "Enlace de Instagram" }),
        email: fields.text({ label: "Email de contacto" }),
        envioCents: fields.integer({ label: "Gastos de envío (céntimos)", defaultValue: 495 }),
        gratisDesdeCents: fields.integer({ label: "Envío gratis a partir de (céntimos)", defaultValue: 4000 }),
      },
    }),
  },
});
```

- [ ] **Step 3: Admin routes.** `src/app/keystatic/[[...params]]/page.tsx` with `makePage` from `@keystatic/next/ui/app` and `src/app/api/keystatic/[...params]/route.ts` with `makeRouteHandler` from `@keystatic/next/route-handler`, both importing the root config (per the installed version's docs — the package README ships in `node_modules`).
- [ ] **Step 4: Verify (gate).** `npm run build` succeeds; dev server: `/keystatic` returns 200. `npm test` still green.
- [ ] **Step 5: Commit.** `git add -A && git commit -m "feat: add Keystatic admin with content schema"`

### Task B2: Content migration

**Files:**
- Create: `content/categorias/galletas.yaml`, `content/productos/*.yaml` (6), `content/inicio.yaml`, `content/estuche.yaml`, `content/resultado.yaml`, `content/ajustes.yaml`
- Create: `public/images/productos/<slug>.svg` (copies of the six from `public/galletas/`)

**Source of truth (verbatim):** field values come from the existing repo — products from `src/data/products.ts` (all fields incl. `sensory`→`sensorial`, `notes`→`notas`, `ingredients`→`ingredientes`), home texts from `src/app/page.tsx`, estuche texts + `ESTUCHE_PRICE_CENTS` (1750) from `src/app/estuche/page.tsx` + `src/data/products.ts`, gracias/cancelado texts from their pages, brand/footer from `src/app/layout.tsx`. `formato` = "Caja de doce galletas" for all six; `disponible: true`; categoria `galletas` (nombre "Galletas", descripcion "Nuestra colección de galletas artesanas.", orden 1, mostrarEnMenu true). Ajustes contact fields: empty strings (mamá fills them in).

**Format check:** before hand-writing all files, create ONE test entry through the admin UI is not possible headlessly — instead write `content/categorias/galletas.yaml` first, then run the B3 scratch check (`npx tsx`-style script or a temporary vitest) to confirm the reader parses it; then write the rest in the same format. Keystatic local YAML is plain `campo: valor` mapping; the `imagen` field stores the filename (e.g. `imagen: pistacho.svg`).

- [ ] **Step 1:** Copy the six SVGs into `public/images/productos/`.
- [ ] **Step 2:** Write all content files from the sources above.
- [ ] **Step 3: Verify.** Dev server `/keystatic` lists 1 categoría, 6 productos, and the four singletons with correct values (curl the keystatic API or check via the reader in B3 — at minimum `npm run build` still green).
- [ ] **Step 4: Commit.** `git add content public/images && git commit -m "feat: migrate catalog and site texts to content files"`

### Task B3: Typed loader + integrity tests

**Files:**
- Create: `src/lib/content.ts`
- Create: `src/lib/content.test.ts`

**Interfaces (produced — used by B4-B6, C1-C4):**

```ts
export type Producto = {
  slug: string; nombre: string; categoria: string; descripcion: string;
  sensorial: string; notas: string[]; ingredientes: string[];
  priceCents: number; imagen: string; // full public path
  disponible: boolean; formato: string;
};
export type Categoria = { slug: string; nombre: string; descripcion: string; orden: number; mostrarEnMenu: boolean };
export type Pagina = { slug: string; titulo: string; mostrarEnMenu: boolean; contenido: unknown };
export async function getProductos(): Promise<Producto[]>;
export async function getProducto(slug: string): Promise<Producto | undefined>;
export async function getCategorias(): Promise<Categoria[]>; // sorted by orden
export async function getPaginas(): Promise<Pagina[]>;
export async function getInicio(): Promise<...>; getEstucheContenido(); getResultado(); getAjustes();
export const RESERVED_SLUGS = ["estuche", "cesta", "gracias", "cancelado", "keystatic", "api"];
```

Implementation: `createReader(process.cwd(), keystaticConfig)` from `@keystatic/core/reader`, wrapped in React `cache()`; `priceCents` maps from `precioCents`; `imagen` maps to `/images/productos/<file>`.

- [ ] **Step 1: Failing integrity tests** — `src/lib/content.test.ts`: 6 productos; globally unique slugs across productos+categorias+paginas and none in `RESERVED_SLUGS`; every producto: exactly 3 notas, 2-3 ingredientes, `priceCents` positive integer, `categoria` exists, image file exists on disk, non-empty sensorial/descripcion/formato; categorias non-empty; estuche singleton `precioCents` > every producto price; ajustes envío fields positive.
- [ ] **Step 2: RED**, then implement the loader. **Step 3: GREEN** (`npm test`).
- [ ] **Step 4: Commit.** `git add src/lib/content.* && git commit -m "feat: typed content loader with integrity tests"`

### Task B4: Checkout and composer consume the loader

**Files:**
- Modify: `src/lib/checkout.ts` (parse/build functions take `catalog: CatalogProduct[]` — a minimal type `{ slug, name, description, priceCents, disponible }` satisfied by both old `Product` and new `Producto` (map `nombre`→name, etc. via an adapter in the route); estuche price becomes a parameter: `buildEstucheSessionParams(selections, origin, estuchePriceCents)`; `parseLinesRequest(body, catalog, estuchePriceCents)`)
- Modify: `src/app/api/checkout/route.ts` (loads catalog + estuche price via the loader per request — build-time cached; passes them in)
- Modify: `src/components/EstucheBuilder.tsx` + `src/app/estuche/page.tsx` (page fetches galletas-category productos + estuche singleton server-side and passes them as props; builder becomes catalog-agnostic via props `productos` and `precioCents`)
- Modify: tests to pass explicit catalogs (keep using `products` from `@/data/products` as fixtures for now — deleted in B6 when fixtures move local to the test files).

- [ ] **Step 1:** Refactor with tests updated as you go (RED/GREEN per function).
- [ ] **Step 2: Verify.** `npm test` green; build green; dev flow checks: all three body shapes still work against content-derived catalog.
- [ ] **Step 3: Commit.** `git add -A && git commit -m "feat: checkout and composer read the content catalog"`

### Task B5: Content-driven routes, nav, and pages

**Files:**
- Create: `src/app/[slug]/page.tsx` (async: category page — nombre, descripcion, product grid via ProductCard — or content page — titulo + rendered `contenido` document via Keystatic's DocumentRenderer or manual block mapping; else `notFound()`; `generateStaticParams` from categorias + paginas)
- Create: `src/app/[slug]/[producto]/page.tsx` (moved product page: loads via `getProducto`, verifies `categoria === params.slug`, renders exactly today's editorial layout with `formato` as eyebrow)
- Delete: `src/app/galletas/[slug]/page.tsx` (the old route — `/galletas/pistacho` now resolves through the new dynamic pair identically)
- Modify: `src/app/layout.tsx` (async; nav from `getCategorias()` + `getPaginas()` where `mostrarEnMenu`, + "Crea tu estuche" + Cesta; brand + footer from `getAjustes()`)
- Modify: `src/app/page.tsx` (async; hero/claim/historia/cita from `getInicio()`; one collection section per categoria in orden with its productos; estuche teaser unchanged)
- Modify: `src/app/gracias/page.tsx`, `src/app/cancelado/page.tsx` (texts from `getResultado()`), `src/app/estuche/page.tsx` (titulo/intro from singleton — if not already in B4)
- Modify: `src/components/ProductCard.tsx` (link `/${product.categoria}/${product.slug}`; props switch to `Producto`)

- [ ] **Step 1:** Implement route by route, verifying with curl after each (`/galletas`, `/galletas/pistacho`, `/`, a test página created by hand in content).
- [ ] **Step 2: Verify.** `npm test`; `npm run build` — route table shows `/[slug]` and `/[slug]/[producto]` SSG with 1 category + 6 products; curls 200: `/`, `/galletas`, `/galletas/pistacho`, `/estuche`, `/cesta`; 404: `/no-existe`.
- [ ] **Step 3: Commit.** `git add -A && git commit -m "feat: content-driven routes, navigation, and page texts"`

### Task B6: Retire the hardcoded catalog + Phase B verification

**Files:**
- Delete: `src/data/products.ts`, `src/data/products.test.ts` (integrity now lives in `content.test.ts`; the estuche-asset check moves there)
- Modify: any file still importing `@/data/products` (tests get local fixtures: define a `FIXTURE_CATALOG` array inside `checkout.test.ts` / `cesta.test.ts` with 2-3 inline products matching the CatalogProduct shape; `ESTUCHE_PRICE_CENTS` references in tests become a literal alongside the fixture)
- Modify: `src/lib/cesta.ts` — it currently imports `ESTUCHE_PRICE_CENTS` and `type Product` from `@/data/products`. Change `totalCents(cesta, catalog, estuchePriceCents: number)` (third param replaces the import) and type the catalog as the `CatalogProduct` shape from `@/lib/checkout`. Callers (CestaPanel, CestaPage) receive catalog + estuche price as props threaded from a server component (layout fetches via the loader and passes into `CestaProvider`); update `cesta.test.ts` accordingly.

- [ ] **Step 1:** Remove, refactor tests to fixtures, RED/GREEN as you go.
- [ ] **Step 2: Phase B verification.** `grep -rn "@/data/products" src/` → nothing; `npm test` green; `npm run build` green; admin CRUD smoke: create + delete a test product via the dev admin HTTP API or by writing/removing a content file, confirming the home page updates.
- [ ] **Step 3: Commit.** `git add -A && git commit -m "feat: content files are the single source of truth"`

---

## Phase C — Listo para vender

### Task C1: Shipping, pickup, and IVA labeling

**Files:**
- Modify: `src/lib/checkout.ts` + tests: all three session builders gain a final param `envio: { envioCents: number; gratisDesdeCents: number }` and include:

```ts
shipping_address_collection: { allowed_countries: ["ES" as const] },
phone_number_collection: { enabled: true },
shipping_options: [
  { shipping_rate_data: { display_name: "Envío a domicilio", type: "fixed_amount" as const, fixed_amount: { amount: goodsTotal >= envio.gratisDesdeCents ? 0 : envio.envioCents, currency: "eur" } } },
  { shipping_rate_data: { display_name: "Recogida en el obrador", type: "fixed_amount" as const, fixed_amount: { amount: 0, currency: "eur" } } },
],
```

  where `goodsTotal` is computed from the built line items (sum unit_amount × quantity). Tests: threshold below/above → envío amount `envioCents`/0; pickup always 0; address collection ES; phone enabled.
- Modify: `src/app/api/checkout/route.ts` (reads envío config via `getAjustes()`, passes through)
- Modify: price displays: product page, `/cesta` total, panel total, composer CTA area — one quiet "IVA incluido" line per view (`text-xs text-ink/70`).

- [ ] Steps: failing tests → RED → implement → GREEN → UI labels → verify (`npm test`, build, dev POST returns session URL — Stripe accepts the params in test mode) → commit `feat: shipping options and IVA labeling`.

### Task C2: Disponible / Agotado

**Files:**
- Modify: `src/lib/checkout.ts` + tests: `parseCheckoutRequest` / `parseEstucheRequest` / `parseLinesRequest` reject catalog hits with `disponible === false` → `{ ok: false, error: "Producto no disponible" }` (tests with a fixture where one product is unavailable, covering all three shapes).
- Modify: product page (`[slug]/[producto]`): when `!disponible`, replace price+BuyButton with `<p>Agotado — vuelve pronto.</p>` (font-display, burdeos) and skip the IVA line.
- Modify: `ProductCard.tsx`: quiet "Agotado" badge (small burdeos-bordered chip) when unavailable.
- Modify: estuche page/builder: only `disponible` galletas products are offered.

- [ ] Steps: failing tests → RED → implement → GREEN → UI states → verify (toggle a product's `disponible` in its content file; home shows badge, product page shows Agotado, checkout POST for it → 400 "Producto no disponible"; toggle back) → commit `feat: enforce product availability`.

### Task C3: Legal pages + footer links

**Files:**
- Create: `content/paginas/aviso-legal.yaml`, `content/paginas/privacidad.yaml`, `content/paginas/condiciones-de-venta.yaml` — Spanish draft content (write complete reasonable drafts: identity placeholders in brackets like `[Nombre del titular]`, RGPD rights summary, perishable-goods withdrawal exception, IVA-inclusive pricing note; each ends with "Borrador — revisar profesionalmente antes de vender."); `mostrarEnMenu: false`.
- Modify: `src/app/layout.tsx` footer: links to the three pages (small, `text-porcelain/70`).
- Modify: README: legal-review warning line.

- [ ] Steps: write content → verify pages render at `/aviso-legal` etc. → integrity tests still green (slugs legal) → commit `feat: seed legal page drafts`.

### Task C4: Image optimization, SEO, analytics

**Files:**
- Modify: `ProductCard.tsx` + `[slug]/[producto]/page.tsx`: content images via `next/image` (`fill` or width/height 800, `sizes` responsive; SVGs from content require `dangerouslyAllowSVG: true` + `contentSecurityPolicy` in `next.config.ts` images config until photos replace them — set that).
- Create: `src/app/sitemap.ts` (home, estuche, categorias, productos, paginas from the loader; base URL from `APP_URL` env with localhost fallback) and `src/app/robots.ts` (allow all, disallow `/keystatic` + `/api`, sitemap link).
- Modify: `[slug]/page.tsx` + `[slug]/[producto]/page.tsx`: `generateMetadata` from content (title `<nombre> — Lucena`, description from sensorial/descripcion).
- Add: `npm install @vercel/analytics`; `<Analytics />` in the root layout (inert until deployed on Vercel).

- [ ] Steps: implement → verify (`npm run build`; curl `/sitemap.xml` + `/robots.txt` 200; product page head contains its own title/description; images render via `/_next/image` URLs) → `npm test` → commit `feat: image optimization, SEO artifacts, analytics`.

### Task C5: Final verification + polish pass

- [ ] **Step 1:** Full suite + build; complete curl matrix: pages (`/`, `/galletas`, `/galletas/pistacho`, `/estuche`, `/cesta`, `/aviso-legal`, `/gracias`, `/cancelado`, `/sitemap.xml`, `/robots.txt`, `/opengraph-image`, `/keystatic`) all 200; checkout: three shapes valid → 200 with Stripe URL, invalid + agotado → 400.
- [ ] **Step 2:** Design-polish pass by code inspection (token discipline incl. new panel/badges; focus-visible on all new interactive elements; chips/badges wrap on mobile; "IVA incluido" once per view; no horizontal scroll). Token-based fixes only.
- [ ] **Step 3:** Update README (admin usage section in Spanish for the editor: how to run, edit, what rebuilds; GitHub-mode note for deploy; legal warning).
- [ ] **Step 4:** Commit `polish: final verification for cesta, platform, and sale readiness`.
