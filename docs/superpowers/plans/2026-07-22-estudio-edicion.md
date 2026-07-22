# El Estudio & Edición Sencilla Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Instant at-home editing (local-mode admin + `/estudio` split-screen with auto-refreshing preview), a Spanish editor guide at `/como-editar`, and the auto-deploy loop verified end to end.

**Architecture:** `keystatic.config.ts` picks storage by `NODE_ENV` (dev = local files → instant hot content, prod = GitHub commits). `/estudio` is a dev-only server page (`notFound()` in production) rendering a client split-shell: admin iframe left, site iframe right with a page selector and a 2-second auto-refresh. The guide is seeded `paginas` content. Task 4 is controller-run (deploy verification involves the live site and user actions).

**Tech Stack:** Existing only — no new dependencies.

**Spec:** `docs/superpowers/specs/2026-07-22-estudio-edicion-design.md`

## Global Constraints

- All user-facing copy Spanish; code/comments English. Tokens only (porcelain/ink/caramel/line/error/burdeos, `bg-white`); focus-visible treatment on interactive elements.
- `/estudio` must 404 in production (page-level `notFound()` guard — NOT in a layout).
- No new npm dependencies. All 99 tests keep passing; content integrity rules unchanged (`como-editar` must not collide with reserved or existing slugs).
- Branch: `feature/estudio` from main; commit per task.

---

### Task 1: Dual-mode storage

**Files:**
- Modify: `keystatic.config.ts` (storage selector only)

**Interfaces:**
- Consumes: existing config.
- Produces: dev admin operates on local files (no GitHub login locally); prod unchanged. Task 2's save-to-see loop depends on this.

- [ ] **Step 1: Replace the `storage:` value** in `keystatic.config.ts` with:

```ts
  storage:
    process.env.NODE_ENV === "development"
      ? { kind: "local" }
      : { kind: "github", repo: { owner: "jucamohedano", name: "lucena" } },
```

- [ ] **Step 2: Verify.** `npm test` (99/99). `npm run build` (green — the GitHub-mode branch of the build reads the Keystatic env vars from `.env.local`). Dev server (running on port 3000; reuse, never kill): curl `/keystatic` → 200; the admin no longer requires GitHub sign-in locally (local mode).
- [ ] **Step 3: Commit.** `git add keystatic.config.ts && git commit -m "feat: local-mode admin in development"`

### Task 2: El Estudio split-screen

**Files:**
- Create: `src/app/estudio/page.tsx`
- Create: `src/components/EstudioShell.tsx`
- Modify: `src/lib/content.ts` (`RESERVED_SLUGS` gains `"estudio"` — the new route must not be shadowable by content; the existing integrity test enforces it automatically)

**Interfaces:**
- Consumes: `getCategorias`, `getProductos`, from `@/lib/content` (loader, Task B3 of the platform plan).
- Produces: `/estudio` (dev-only). `EstudioShell({ opciones }: { opciones: { label: string; path: string }[] })`.

- [ ] **Step 1: Create `src/app/estudio/page.tsx`**

```tsx
import { notFound } from "next/navigation";
import { EstudioShell } from "@/components/EstudioShell";
import { getCategorias, getProductos } from "@/lib/content";

// Split-screen editing workbench; development only.
export default async function EstudioPage() {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }
  const [categorias, productos] = await Promise.all([
    getCategorias(),
    getProductos(),
  ]);
  const opciones = [
    { label: "Inicio", path: "/" },
    ...categorias.map((c) => ({ label: c.nombre, path: `/${c.slug}` })),
    ...productos.map((p) => ({
      label: `— ${p.nombre}`,
      path: `/${p.categoria}/${p.slug}`,
    })),
    { label: "El estuche", path: "/estuche" },
    { label: "La cesta", path: "/cesta" },
  ];
  return <EstudioShell opciones={opciones} />;
}
```

- [ ] **Step 2: Create `src/components/EstudioShell.tsx`**

```tsx
"use client";

import { useEffect, useRef, useState } from "react";

type Opcion = { label: string; path: string };

export function EstudioShell({ opciones }: { opciones: Opcion[] }) {
  const [pagina, setPagina] = useState(opciones[0]?.path ?? "/");
  const [auto, setAuto] = useState(true);
  const previewRef = useRef<HTMLIFrameElement>(null);

  function refrescar() {
    previewRef.current?.contentWindow?.location.reload();
  }

  useEffect(() => {
    if (!auto) return;
    const id = setInterval(refrescar, 2000);
    return () => clearInterval(id);
  }, [auto]);

  return (
    <div className="flex h-screen">
      <section className="h-full w-1/2 border-r border-line" aria-label="Edición">
        <iframe src="/keystatic" title="Edición" className="h-full w-full" />
      </section>
      <section className="flex h-full w-1/2 flex-col" aria-label="Vista previa">
        <div className="flex items-center gap-3 border-b border-line bg-white px-4 py-2">
          <span className="font-display text-sm">Vista previa</span>
          <label className="sr-only" htmlFor="estudio-pagina">
            Página
          </label>
          <select
            id="estudio-pagina"
            value={pagina}
            onChange={(e) => setPagina(e.target.value)}
            className="border border-line bg-porcelain px-2 py-1 text-sm focus-visible:outline-2 focus-visible:outline-caramel"
          >
            {opciones.map((o) => (
              <option key={o.path} value={o.path}>
                {o.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={refrescar}
            className="border border-ink px-3 py-1 text-xs uppercase tracking-widest transition-colors enabled:hover:bg-ink enabled:hover:text-porcelain focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-caramel"
          >
            Actualizar
          </button>
          <label className="flex items-center gap-1 text-xs text-ink/70">
            <input
              type="checkbox"
              checked={auto}
              onChange={(e) => setAuto(e.target.checked)}
              className="focus-visible:outline-2 focus-visible:outline-caramel"
            />
            Auto
          </label>
        </div>
        <iframe
          ref={previewRef}
          src={pagina}
          key={pagina}
          title="Vista previa"
          className="h-full w-full flex-1"
        />
      </section>
    </div>
  );
}
```

- [ ] **Step 3: Verify.** Dev server: curl `/estudio` → 200, HTML contains `Vista previa` and both `<iframe`. `npm test` green; `npm run build` green (the page compiles; guard makes it 404 at prod runtime). **Framing check:** load `/estudio` HTML and confirm `/keystatic` iframe src present; if Keystatic visibly refuses framing at runtime (blank left pane in a browser — cannot be fully verified headless), implement the spec's fallback: replace the left iframe with a centered panel linking `/keystatic` (`target="_blank"`, button styling per existing CTAs) and note it in the report.
- [ ] **Step 4: Commit.** `git add src/app/estudio src/components/EstudioShell.tsx && git commit -m "feat: El Estudio split-screen editing workbench"`

### Task 3: `/como-editar` guide content

**Files:**
- Create: `content/paginas/como-editar.yaml`
- Create: `content/paginas/como-editar/contenido.mdoc`

**Format:** mirror the existing legal pages exactly (see `content/paginas/privacidad.yaml` + its `contenido.mdoc` — same YAML keys, same mdoc document format).

- [ ] **Step 1: Create `content/paginas/como-editar.yaml`**

```yaml
titulo: Cómo editar la tienda
mostrarEnMenu: false
```

- [ ] **Step 2: Create `content/paginas/como-editar/contenido.mdoc`** with this content (verbatim):

```markdoc
## Publicar desde cualquier sitio

Entra en el panel de edición y accede con tu cuenta de GitHub. Edita lo que
necesites y pulsa **Guardar**. No toques el selector de ramas de la
izquierda: trabaja siempre en «main». Tu cambio aparece en la web en
aproximadamente un minuto.

## Probar y aprender en casa

En el ordenador del obrador existe «El Estudio»: la pantalla dividida con
la edición a la izquierda y la web a la derecha. Guarda un cambio y lo
verás aparecer al momento. Lo que editas en casa se publica cuando se sube
al repositorio; para publicar directamente, usa el panel de edición de la
web.

## Qué controla cada sección

- **Productos** — cada dulce: nombre, foto, precio (en céntimos, IVA
  incluido), descripción, notas de cata e ingredientes.
- **Categorías** — las familias del menú (galletas, tartas…) y su orden.
- **Páginas** — páginas de texto como esta o las legales.
- **Página de inicio** — los textos de la portada.
- **El estuche** — los textos y el precio del estuche personalizado.
- **Gracias / Cancelado** — los mensajes tras el pago.
- **Ajustes** — marca, pie de página, contacto y gastos de envío.

## Disponible y agotado

Cada producto tiene la casilla **Disponible**. Si la desmarcas, el
producto muestra «Agotado», no se puede comprar y desaparece del estuche.
Vuelve a marcarla cuando lo hornees de nuevo.

## Si aparece un mensaje en rojo

Falta algún campo obligatorio (por ejemplo la foto o la frase sensorial).
No se puede guardar nada incompleto, así que no hay peligro de romper la
web: completa el campo y guarda otra vez.
```

- [ ] **Step 3: Verify.** `npm test` green (integrity: slug unique, non-reserved). Dev: curl `/como-editar` → 200 containing "Cómo editar la tienda"; `/` and the footer contain NO link to it (grep the home HTML for `como-editar` → 0).
- [ ] **Step 4: Commit.** `git add content/paginas && git commit -m "feat: seed editor guide page"`

### Task 4 (CONTROLLER-RUN): merge, auto-deploy proof, cleanup

- [ ] Merge `feature/estudio` → main (tests on merged result), push.
- [ ] Auto-deploy check: `npx vercel ls` — a new deployment sourced from GitHub should appear for the push. If none, the git connection is still pending (user dashboard step) — deploy manually and note it.
- [ ] Production matrix: `/estudio` → 404, `/como-editar` → 200, `/keystatic` → 200, home/checkout spot checks.
- [ ] User E2E: delete `test-product` in the DEPLOYED admin → observe an unattended rebuild removing it from the live site; then remove the orphaned `public/images/productos/test-product.svg` locally (after `git pull`), commit, push (second auto-deploy proof).
- [ ] Update README's editor section: mention El Estudio and `/como-editar`.
