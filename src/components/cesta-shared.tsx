"use client";

import { useState } from "react";
import type { CatalogProduct } from "@/lib/checkout";
import type { CestaLine } from "@/lib/cesta";

export function estucheMixLabel(
  mix: Record<string, number>,
  catalog: CatalogProduct[],
): string {
  return Object.entries(mix)
    .map(([slug, count]) => {
      const product = catalog.find((p) => p.slug === slug);
      return product ? `${count}× ${product.name}` : null;
    })
    .filter((label): label is string => label !== null)
    .join(", ");
}

export const CHECKOUT_FAILED_ERROR =
  "No se ha podido iniciar el pago. Inténtalo de nuevo.";

export type CheckoutStatus =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "error"; message: string };

export function useCestaCheckout() {
  const [status, setStatus] = useState<CheckoutStatus>({ kind: "idle" });

  async function startCheckout(lines: CestaLine[]) {
    setStatus({ kind: "loading" });
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ lines }),
      });
      const data: { url?: string; error?: string } = await res.json();
      if (!res.ok || !data.url) {
        setStatus({ kind: "error", message: data.error ?? CHECKOUT_FAILED_ERROR });
        return;
      }
      window.location.assign(data.url);
    } catch {
      setStatus({ kind: "error", message: CHECKOUT_FAILED_ERROR });
    }
  }

  return { status, startCheckout };
}
