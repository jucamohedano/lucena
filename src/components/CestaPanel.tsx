"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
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

export function CestaPanel() {
  const { cesta, panelOpen, closePanel, removeLineAt, setQuantityAt } =
    useCesta();
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!panelOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") closePanel();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [panelOpen, closePanel]);

  useEffect(() => {
    if (panelOpen) closeButtonRef.current?.focus();
  }, [panelOpen]);

  if (!panelOpen) return null;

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
        <li key={index} className="flex items-center justify-between gap-4 py-4">
          <div className="min-w-0">
            <p className="truncate text-sm">{product.name}</p>
            <p className="text-sm text-ink/60">
              {formatPriceEUR(product.priceCents)}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <div className="flex items-center border border-line">
              <button
                type="button"
                aria-label={`Reducir cantidad de ${product.name}`}
                disabled={line.quantity <= 1}
                onClick={() => setQuantityAt(index, line.quantity - 1)}
                className="px-3 py-1 text-lg enabled:hover:bg-line/50 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel"
              >
                −
              </button>
              <span aria-live="polite" className="w-8 text-center text-sm tabular-nums">
                {line.quantity}
              </span>
              <button
                type="button"
                aria-label={`Aumentar cantidad de ${product.name}`}
                disabled={line.quantity >= MAX_QUANTITY}
                onClick={() => setQuantityAt(index, line.quantity + 1)}
                className="px-3 py-1 text-lg enabled:hover:bg-line/50 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel"
              >
                +
              </button>
            </div>
            <button
              type="button"
              aria-label={`Quitar ${product.name} de la cesta`}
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
      <li key={index} className="flex items-center justify-between gap-4 py-4">
        <div className="min-w-0">
          <p className="text-sm">Estuche personalizado</p>
          <p className="truncate text-sm text-ink/60">
            {estucheMixLabel(line.mix)}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <p className="text-sm text-ink/60">
            {formatPriceEUR(ESTUCHE_PRICE_CENTS)}
          </p>
          <button
            type="button"
            aria-label="Quitar el estuche de la cesta"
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
    <div className="fixed inset-0 z-50">
      <div
        aria-hidden="true"
        onClick={closePanel}
        className="absolute inset-0 bg-ink/40"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Cesta"
        className="absolute right-0 top-0 flex h-full w-full max-w-sm flex-col bg-white shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-line px-6 py-5">
          <h2 className="font-display text-xl">Cesta</h2>
          <button
            ref={closeButtonRef}
            type="button"
            aria-label="Cerrar cesta"
            onClick={closePanel}
            className="text-2xl leading-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel"
          >
            ×
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {cesta.lines.length === 0 ? (
            <p className="text-sm text-ink/60">Tu cesta está vacía.</p>
          ) : (
            <ul className="divide-y divide-line">
              {cesta.lines.map((line, index) => renderLine(line, index))}
            </ul>
          )}
        </div>

        <div className="border-t border-line px-6 py-5">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-sm text-ink/60">Total</span>
            <span className="font-display text-xl" aria-live="polite">
              {formatPriceEUR(totalCents(cesta, products))}
            </span>
          </div>
          <button
            type="button"
            onClick={handleCheckout}
            disabled={cesta.lines.length === 0 || status === "loading"}
            className="w-full border border-ink bg-ink px-8 py-3 text-sm uppercase tracking-widest text-porcelain transition-colors enabled:hover:border-burdeos enabled:hover:bg-burdeos disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel"
          >
            {status === "loading" ? "Un momento…" : "Finalizar compra"}
          </button>
          {status === "error" && (
            <p role="alert" className="mt-4 text-sm text-error">
              No se ha podido iniciar el pago. Inténtalo de nuevo.
            </p>
          )}
          <Link
            href="/cesta"
            onClick={closePanel}
            className="mt-4 block text-center text-sm text-ink/70 underline-offset-4 hover:text-caramel hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel"
          >
            Ver la cesta
          </Link>
        </div>
      </div>
    </div>
  );
}
