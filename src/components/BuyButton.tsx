"use client";

import { useState } from "react";
import { MAX_QUANTITY } from "@/lib/checkout";
import { useCesta } from "@/components/CestaProvider";

export function BuyButton({ slug }: { slug: string }) {
  const [quantity, setQuantity] = useState(1);
  const { addProductToCesta, openPanel } = useCesta();

  function handleAdd() {
    addProductToCesta(slug, quantity);
    openPanel();
    setQuantity(1);
  }

  return (
    <div className="mt-8">
      <div className="flex items-center gap-6">
        <div className="flex items-center border border-line">
          <button
            type="button"
            aria-label="Reducir cantidad"
            disabled={quantity <= 1}
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="px-4 py-3 text-lg enabled:hover:bg-line/50 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel"
          >
            −
          </button>
          <span aria-live="polite" className="w-10 text-center tabular-nums">
            {quantity}
          </span>
          <button
            type="button"
            aria-label="Aumentar cantidad"
            disabled={quantity >= MAX_QUANTITY}
            onClick={() => setQuantity((q) => Math.min(MAX_QUANTITY, q + 1))}
            className="px-4 py-3 text-lg enabled:hover:bg-line/50 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel"
          >
            +
          </button>
        </div>
        <button
          type="button"
          onClick={handleAdd}
          className="flex-1 border border-ink bg-ink px-8 py-3 text-sm uppercase tracking-widest text-porcelain transition-colors hover:border-burdeos hover:bg-burdeos focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel sm:flex-none"
        >
          Añadir a la cesta
        </button>
      </div>
    </div>
  );
}
