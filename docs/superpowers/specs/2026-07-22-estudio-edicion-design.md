# Lucena — El Estudio & Edición Sencilla: Design

**Date:** 2026-07-22
**Status:** Approved by user (conversation), pending spec review
**Builds on:** the deployed GitHub-mode admin (main @ b3eab21+)

## Goal

Make the admin usable by a non-expert: no branch ceremony (save straight
to `main`), and a split-screen editing experience at home — form on the
left, rendered site on the right, changes visible seconds after each
save. Explicitly NOT keystroke-live preview (rejected as a CMS migration;
user accepted save-to-see).

## 1. Dual-mode storage

`keystatic.config.ts` selects by environment:

- `NODE_ENV === "development"` → `{ kind: "local" }`: saves write the
  repo's files directly; the running dev site reflects them immediately.
- otherwise → `{ kind: "github", repo: jucamohedano/lucena }`: unchanged
  remote flow (commits, ~1 min to live once auto-deploy is connected).

Consequence (documented in the guide): home-mode edits are local file
changes — visible instantly, published when committed and pushed. Remote
admin publishes directly.

## 2. El Estudio — `/estudio` (development only)

A dev-only split-screen page; in production it `notFound()`s (page-level
guard, same pattern the admin used pre-GitHub-mode).

- **Left pane:** the Keystatic admin in an iframe (`/keystatic`).
- **Right pane:** the site in an iframe, with a small toolbar:
  - page selector (Inicio, each categoría, each producto, El estuche,
    Cesta — options built from the content loader),
  - "Actualizar" button,
  - "Auto" toggle (default on): reloads the right pane every 2 seconds so
    a save appears without any click. Plain iframe reload is acceptable;
    scroll preservation is nice-to-have, not required.
- Full-viewport layout, minimal chrome, Spanish labels ("El Estudio",
  "Vista previa", "Actualizar", "Auto").
- Both iframes are same-origin (the dev server), so no frame-blocking
  issues are expected; if Keystatic refuses to render framed, fall back
  to a "left pane" that is a prominent link opening the admin in a
  second window, keeping the auto-refreshing preview pane — degrade
  gracefully rather than fight the library.

## 3. Editor's guide — `/como-editar` (seeded content page)

A `paginas` entry, `mostrarEnMenu: false`, not linked anywhere (a
bookmark page). Spanish, written for the obrador:

- Publicar desde cualquier sitio: the deployed admin URL, sign in with
  GitHub, edit, **Guardar** — "ignora el selector de ramas; trabaja
  siempre en main"; the change is live in about a minute.
- Probar y aprender en casa: El Estudio — edit left, watch right; save
  to see; these edits publish when pushed.
- What each collection/singleton controls (one line each).
- The Disponible toggle and what "Agotado" does.
- Required fields: the admin refuses incomplete saves; red messages mean
  something is missing — nothing breaks.

Editable later from the admin like any page.

## 4. Close the auto-deploy loop (operational)

- Prerequisite (user, one-time): GitHub login connection at
  vercel.com/account/login-connections.
- Then: `vercel git connect`, and the end-to-end proof: delete
  `test-product` in the REMOTE admin → commit lands on main → Vercel
  rebuilds unattended → product gone from the live site. Sweep the
  hand-placed `public/images/productos/test-product.svg` in the same
  cycle.

## Error handling

- `/estudio` in production: 404. Missing content for the page selector:
  the selector simply lists what exists.
- Auto-refresh failures (dev server hiccup): the iframe shows the
  browser's error until the next tick; no custom handling.

## Testing

- Existing 99 tests keep passing (the storage conditional does not
  affect the reader; integrity tests gain the `como-editar` slug
  implicitly via global-uniqueness checks).
- `/estudio`: dev curl 200 + contains both panes; prod build route
  404s (verified in the deploy matrix).
- Guide page: renders at `/como-editar`, absent from nav and footer.
- Manual: the split-screen save-to-see loop, verified by the user.

## Out of scope (deliberate)

Keystroke-live preview, CMS migration, remote split-screen, hiding
Keystatic's branch UI (unsupported by the library; the guide addresses
it), scroll-preserving preview reloads.
