"use client";

import { useState } from "react";
import { MAX_QUANTITY } from "@/lib/checkout";

export function BuyButton({ slug }: { slug: string }) {
  const [quantity, setQuantity] = useState(1);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");

  async function handleBuy() {
    setStatus("loading");
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug, quantity }),
      });
      const data: { url?: string } = await res.json();
      if (!res.ok || !data.url) throw new Error("checkout failed");
      window.location.assign(data.url);
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className="mt-8">
      <div className="flex items-center gap-6">
        <div className="flex items-center border border-line">
          <button
            type="button"
            aria-label="Reducir cantidad"
            disabled={quantity <= 1 || status === "loading"}
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="px-4 py-3 text-lg enabled:hover:bg-line/50 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-caramel"
          >
            −
          </button>
          <span aria-live="polite" className="w-10 text-center tabular-nums">
            {quantity}
          </span>
          <button
            type="button"
            aria-label="Aumentar cantidad"
            disabled={quantity >= MAX_QUANTITY || status === "loading"}
            onClick={() => setQuantity((q) => Math.min(MAX_QUANTITY, q + 1))}
            className="px-4 py-3 text-lg enabled:hover:bg-line/50 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-caramel"
          >
            +
          </button>
        </div>
        <button
          type="button"
          onClick={handleBuy}
          disabled={status === "loading"}
          className="flex-1 border border-ink bg-ink px-8 py-3 text-sm uppercase tracking-widest text-porcelain transition-colors enabled:hover:border-burdeos enabled:hover:bg-burdeos disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel sm:flex-none"
        >
          {status === "loading" ? "Un momento…" : "Comprar"}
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
