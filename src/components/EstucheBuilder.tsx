"use client";

import { useState } from "react";
import { ESTUCHE_SIZE } from "@/lib/checkout";
import { formatPriceEUR } from "@/lib/format";
import { useCesta } from "@/components/CestaProvider";

type EstucheProducto = { slug: string; nombre: string; sensorial: string };

export function EstucheBuilder({
  productos,
  precioCents,
}: {
  productos: EstucheProducto[];
  precioCents: number;
}) {
  const [counts, setCounts] = useState<Record<string, number>>({});
  const { addEstucheToCesta, openPanel } = useCesta();
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
  const full = total >= ESTUCHE_SIZE;

  function adjust(slug: string, delta: number) {
    setCounts((current) => ({
      ...current,
      [slug]: Math.max(0, (current[slug] ?? 0) + delta),
    }));
  }

  function handleAdd() {
    const mix = Object.fromEntries(
      Object.entries(counts).filter(([, n]) => n > 0),
    );
    addEstucheToCesta(mix);
    openPanel();
    setCounts({});
  }

  return (
    <div>
      <ul className="divide-y divide-line border-y border-line">
        {productos.map((producto) => {
          const count = counts[producto.slug] ?? 0;
          return (
            <li
              key={producto.slug}
              className="flex items-center justify-between gap-4 py-4"
            >
              <div className="min-w-0">
                <h3 className="font-display text-lg">{producto.nombre}</h3>
                <p className="truncate text-sm italic text-ink/60">
                  {producto.sensorial}
                </p>
              </div>
              <div className="flex shrink-0 items-center border border-line">
                <button
                  type="button"
                  aria-label={`Quitar una de ${producto.nombre}`}
                  disabled={count <= 0}
                  onClick={() => adjust(producto.slug, -1)}
                  className="px-4 py-2 text-lg disabled:opacity-40 enabled:hover:bg-line/50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel"
                >
                  −
                </button>
                <span className="w-8 text-center tabular-nums">
                  {count}
                </span>
                <button
                  type="button"
                  aria-label={`Añadir una de ${producto.nombre}`}
                  disabled={full}
                  onClick={() => adjust(producto.slug, 1)}
                  className="px-4 py-2 text-lg disabled:opacity-40 enabled:hover:bg-line/50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel"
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
        <div className="text-right">
          <button
            type="button"
            onClick={handleAdd}
            disabled={total !== ESTUCHE_SIZE}
            className="border border-ink bg-ink px-8 py-3 text-sm uppercase tracking-widest text-porcelain transition-colors enabled:hover:border-burdeos enabled:hover:bg-burdeos disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel"
          >
            Añadir el estuche — {formatPriceEUR(precioCents)}
          </button>
          <p className="mt-2 text-xs text-ink/70">IVA incluido</p>
        </div>
      </div>
    </div>
  );
}
