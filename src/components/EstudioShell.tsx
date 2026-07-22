"use client";

import { useEffect, useRef, useState } from "react";
import { Group, Panel, Separator, useDefaultLayout } from "react-resizable-panels";
import { decidirCambio, seleccionado, type Opcion } from "@/lib/estudio";

// react-resizable-panels' useDefaultLayout defaults its `storage` param to
// the bare `localStorage` global, which throws during server rendering
// (Node has no such global). Supplying our own window-guarded storage keeps
// the hook SSR-safe without losing persistence on the client.
const layoutStorage = {
  getItem: (key: string) =>
    typeof window === "undefined" ? null : window.localStorage.getItem(key),
  setItem: (key: string, value: string) => {
    if (typeof window !== "undefined") window.localStorage.setItem(key, value);
  },
};

export function EstudioShell({ opciones }: { opciones: Opcion[] }) {
  const [src, setSrc] = useState(opciones[0]?.path ?? "/");
  const [actual, setActual] = useState(src);
  const [auto, setAuto] = useState(true);
  const previewRef = useRef<HTMLIFrameElement>(null);

  const autoRef = useRef(auto);
  useEffect(() => {
    autoRef.current = auto;
  }, [auto]);

  const [conexion, setConexion] = useState<
    "conectando" | "conectado" | "reconectando"
  >("conectando");

  const { defaultLayout, onLayoutChanged } = useDefaultLayout({
    id: "estudio-layout",
    storage: layoutStorage,
  });

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      // The Keystatic iframe also hosts the bridge and must not drive the
      // selector — only the preview iframe's pathname updates should land.
      if (event.source !== previewRef.current?.contentWindow) return;
      if (event.origin !== window.location.origin) return;
      const data = event.data as { type?: string; path?: string } | null;
      if (data?.type === "estudio:pathname" && typeof data.path === "string") {
        setActual(data.path);
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const paginaSeleccionada = seleccionado(opciones, src, actual);

  function refrescar() {
    if (document.hidden) return;
    previewRef.current?.contentWindow?.postMessage(
      { type: "estudio:refresh" },
      window.location.origin,
    );
  }

  const pendienteRef = useRef(false);

  useEffect(() => {
    const source = new EventSource("/api/estudio/eventos");
    source.onopen = () => setConexion("conectado");
    source.onerror = () => setConexion("reconectando");
    source.onmessage = () => {
      if (!autoRef.current) return;
      if (document.hidden) {
        pendienteRef.current = true;
        return;
      }
      refrescar();
    };
    return () => source.close();
  }, []);

  useEffect(() => {
    function onVisibilityChange() {
      if (!document.hidden && pendienteRef.current) {
        pendienteRef.current = false;
        refrescar();
      }
    }
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, []);

  return (
    <div className="h-screen">
      <Group
        orientation="horizontal"
        defaultLayout={defaultLayout}
        onLayoutChanged={onLayoutChanged}
      >
        <Panel id="edicion" defaultSize="50%" minSize="20%">
          <section className="h-full" aria-label="Edición">
            <iframe src="/keystatic" title="Edición" className="h-full w-full" />
          </section>
        </Panel>
        <Separator className="w-1 bg-line transition-colors hover:bg-caramel focus-visible:outline-2 focus-visible:outline-caramel data-[separator=active]:bg-caramel" />
        <Panel id="vista-previa" defaultSize="50%" minSize="20%">
          <section className="flex h-full flex-col" aria-label="Vista previa">
            <div className="flex items-center gap-3 border-b border-line bg-white px-4 py-2">
              <span className="font-display text-sm">Vista previa</span>
              <span className="flex items-center gap-1 text-xs text-ink/70">
                <span
                  aria-hidden="true"
                  className={`inline-block h-2 w-2 rounded-full ${
                    conexion === "conectado" ? "bg-burdeos" : "bg-caramel"
                  }`}
                />
                {conexion === "conectando"
                  ? "Conectando…"
                  : conexion === "conectado"
                    ? "Conectado"
                    : "Reconectando…"}
              </span>
              <label className="sr-only" htmlFor="estudio-pagina">
                Página
              </label>
              <select
                id="estudio-pagina"
                value={paginaSeleccionada}
                onChange={(e) => {
                  const valor = e.target.value;
                  const cambio = decidirCambio(valor, src, actual);
                  if (cambio.tipo === "remontar") {
                    setSrc(valor);
                    setActual(valor);
                  } else if (cambio.tipo === "navegar") {
                    previewRef.current?.contentWindow?.location.replace(valor);
                    setActual(valor);
                  }
                }}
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
              src={src}
              key={src}
              title="Vista previa"
              className="w-full flex-1"
            />
          </section>
        </Panel>
      </Group>
    </div>
  );
}
