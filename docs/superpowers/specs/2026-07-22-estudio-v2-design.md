# Lucena — Estudio v2 (Live Preview de Verdad): Design

**Date:** 2026-07-22
**Status:** Approved by user (conversation)
**Builds on:** `2026-07-22-estudio-edicion-design.md` (merged)

## Goal

Upgrade `/estudio` from poll-and-reload to a developer-grade live preview:
push-based, in-place, scroll-preserving updates on save; a resizable,
remembered split; preview↔selector sync; a connection indicator. All
dev-only; production and the remote admin untouched.

## 1. Push refresh pipeline (replaces the 2 s interval)

- **Watcher route** `src/app/api/estudio/eventos/route.ts` (dev-only:
  non-development returns 404): watches `content/` and
  `public/images/` with `chokidar` (added as a devDependency; the route
  guards against running in production builds), emitting Server-Sent
  Events (`text/event-stream` via a `ReadableStream`). Change bursts
  (Keystatic writes several files per save) are debounced ~150 ms into
  one event. Watcher instances are cleaned up when the stream closes.
- **Shell**: `EstudioShell` replaces `setInterval` with an `EventSource`
  on that route; on each event it `postMessage`s
  `{ type: "estudio:refresh" }` into the preview iframe's window
  (same-origin). The manual "Actualizar" button posts the same message;
  the "Auto" toggle now gates whether SSE events trigger it.
- **Preview listener**: a dev-only client component (mounted in the root
  layout ONLY when `NODE_ENV === "development"`; renders null) listens
  for same-origin `message` events with `type === "estudio:refresh"` and
  calls `useRouter().refresh()` — an in-place RSC re-render that re-reads
  the content files (verified: dev renders on demand; loader uses
  per-request `cache()` only) and preserves scroll and client state.
- `document.hidden` guard stays (skip refreshes for hidden tabs).

## 2. Resizable split

`react-resizable-panels` (new dependency): horizontal group wrapping the
two panes; drag separator styled as a thin `line`-colored bar,
`caramel` on hover/focus, keyboard-resizable; `minSize` ~20% per pane;
layout persisted (library persistence keyed by stable ids) so the chosen
split survives reopening; the library's pointer-events-during-drag
protection enabled so dragging over iframes works. Exact component/prop
names follow the INSTALLED major version's docs (the API renamed across
majors — verify in `node_modules`, do not trust memory).

## 3. Preview↔selector sync

The same dev-only listener component posts
`{ type: "estudio:pathname", path }` to `window.parent` on every
pathname change (`usePathname` effect). The shell updates the `<select>`
to the matching option (adding nothing if the path isn't in the list —
e.g. `/gracias`); syncing the select this way must NOT remount the
iframe (the iframe `key` changes only on user-driven select changes).

## 4. Connection indicator

Toolbar dot + label driven by the `EventSource`: "Conectado" (burdeos
dot) on open, "Reconectando…" (caramel) on error — EventSource
auto-reconnects; no custom retry logic.

## Error handling

Watcher route absent/errored → EventSource retries silently; the shell
still works via the manual button. Preview navigation to unlisted paths
→ selector simply doesn't highlight. Production: route 404s; listener
component is not mounted; nothing ships in the prod bundle beyond the
inert null component boundary (verify tree via build).

## Testing

- Existing 99 tests keep passing. New unit tests where pure logic exists
  (debounce helper if extracted; selector-sync path matching if
  extracted as a function).
- Dev verification: curl the SSE route (dev: 200 + `text/event-stream`;
  headers only — don't hang), touch a content file and observe an event
  arrive (scripted `curl -N` with timeout), `/estudio` 200 with the
  panels markup; prod build: SSE route + listener inert, `/estudio`
  still prerendered 404.
- Manual (user): save-in-admin → sub-second in-place update with scroll
  kept; drag + persist the divider; click-through sync; dot behavior.

## Out of scope

Click-to-field overlays (documented ceiling), keystroke-live rendering,
any production/remote behavior change, touching the remote admin flow.
