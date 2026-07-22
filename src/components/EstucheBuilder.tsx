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
                  disabled={count <= 0 || status === "loading"}
                  onClick={() => adjust(product.slug, -1)}
                  className="px-4 py-2 text-lg disabled:opacity-40 enabled:hover:bg-line/50 focus-visible:outline-2 focus-visible:outline-caramel"
                >
                  −
                </button>
                <span className="w-8 text-center tabular-nums">
                  {count}
                </span>
                <button
                  type="button"
                  aria-label={`Añadir una de ${product.name}`}
                  disabled={full || status === "loading"}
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
          className="border border-ink bg-ink px-8 py-3 text-sm uppercase tracking-widest text-porcelain transition-colors enabled:hover:border-burdeos enabled:hover:bg-burdeos disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel"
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
