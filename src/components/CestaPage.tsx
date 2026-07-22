"use client";

import Link from "next/link";
import { useState } from "react";
import { ESTUCHE_PRICE_CENTS, products } from "@/data/products";
import { MAX_QUANTITY } from "@/lib/checkout";
import { totalCents, type CestaLine } from "@/lib/cesta";
import { formatPriceEUR } from "@/lib/format";
import { useCesta } from "@/components/CestaProvider";

function estucheMixLabel(mix: Record<string, number>): string {
  return Object.entries(mix)
    .map(([slug, count]) => {
      const product = products.find((p) => p.slug === slug);
      return product ? `${count}× ${product.name}` : null;
    })
    .filter((label): label is string => label !== null)
    .join(", ");
}

export function CestaPage() {
  const { cesta, removeLineAt, setQuantityAt } = useCesta();
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");

  async function handleCheckout() {
    setStatus("loading");
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ lines: cesta.lines }),
      });
      const data: { url?: string } = await res.json();
      if (!res.ok || !data.url) throw new Error("checkout failed");
      window.location.assign(data.url);
    } catch {
      setStatus("error");
    }
  }

  function renderLine(line: CestaLine, index: number) {
    if (line.kind === "producto") {
      const product = products.find((p) => p.slug === line.slug);
      if (!product) return null;
      return (
        <li key={index} className="flex items-center justify-between gap-4 py-6">
          <div className="min-w-0">
            <p className="font-display text-lg">{product.name}</p>
            <p className="mt-1 text-sm text-ink/60">
              {formatPriceEUR(product.priceCents)}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-4">
            <div className="flex items-center border border-line">
              <button
                type="button"
                aria-label={`Reducir cantidad de ${product.name}`}
                disabled={line.quantity <= 1}
                onClick={() => setQuantityAt(index, line.quantity - 1)}
                className="px-4 py-2 text-lg enabled:hover:bg-line/50 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel"
              >
                −
              </button>
              <span aria-live="polite" className="w-10 text-center tabular-nums">
                {line.quantity}
              </span>
              <button
                type="button"
                aria-label={`Aumentar cantidad de ${product.name}`}
                disabled={line.quantity >= MAX_QUANTITY}
                onClick={() => setQuantityAt(index, line.quantity + 1)}
                className="px-4 py-2 text-lg enabled:hover:bg-line/50 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel"
              >
                +
              </button>
            </div>
            <p className="w-20 text-right text-sm text-ink/60">
              {formatPriceEUR(product.priceCents * line.quantity)}
            </p>
            <button
              type="button"
              aria-label="Quitar de la cesta"
              onClick={() => removeLineAt(index)}
              className="text-sm text-ink/50 underline-offset-4 hover:text-error hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel"
            >
              Quitar
            </button>
          </div>
        </li>
      );
    }

    return (
      <li key={index} className="flex items-center justify-between gap-4 py-6">
        <div className="min-w-0">
          <p className="font-display text-lg">Estuche personalizado</p>
          <p className="mt-1 text-sm text-ink/60">{estucheMixLabel(line.mix)}</p>
        </div>
        <div className="flex shrink-0 items-center gap-4">
          <p className="text-sm text-ink/60">
            {formatPriceEUR(ESTUCHE_PRICE_CENTS)}
          </p>
          <button
            type="button"
            aria-label="Quitar de la cesta"
            onClick={() => removeLineAt(index)}
            className="text-sm text-ink/50 underline-offset-4 hover:text-error hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel"
          >
            Quitar
          </button>
        </div>
      </li>
    );
  }

  return (
    <section className="mx-auto max-w-3xl px-6 py-16 sm:py-24">
      <p className="text-sm uppercase tracking-[0.25em] text-caramel">
        Tu pedido
      </p>
      <h1 className="mt-4 font-display text-4xl sm:text-5xl">Tu cesta</h1>

      {cesta.lines.length === 0 ? (
        <div className="mt-10 border-y border-line py-16 text-center">
          <p className="text-ink/60">Tu cesta está vacía.</p>
          <Link
            href="/#coleccion"
            className="mt-6 inline-block border border-ink px-8 py-3 text-sm uppercase tracking-widest transition-colors hover:bg-ink hover:text-porcelain focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel"
          >
            Ver la colección
          </Link>
        </div>
      ) : (
        <>
          <ul className="mt-10 divide-y divide-line border-y border-line">
            {cesta.lines.map((line, index) => renderLine(line, index))}
          </ul>

          <div className="mt-8 flex items-center justify-between">
            <span className="text-sm text-ink/60">Total</span>
            <span className="font-display text-2xl" aria-live="polite">
              {formatPriceEUR(totalCents(cesta, products))}
            </span>
          </div>

          <button
            type="button"
            onClick={handleCheckout}
            disabled={cesta.lines.length === 0 || status === "loading"}
            className="mt-6 w-full border border-ink bg-ink px-8 py-3 text-sm uppercase tracking-widest text-porcelain transition-colors enabled:hover:border-burdeos enabled:hover:bg-burdeos disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel sm:w-auto"
          >
            {status === "loading" ? "Un momento…" : "Finalizar compra"}
          </button>
          {status === "error" && (
            <p role="alert" className="mt-4 text-sm text-error">
              No se ha podido iniciar el pago. Inténtalo de nuevo.
            </p>
          )}
        </>
      )}
    </section>
  );
}
