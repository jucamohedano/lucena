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

export function useCestaCheckout() {
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");

  async function startCheckout(lines: CestaLine[]) {
    setStatus("loading");
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ lines }),
      });
      const data: { url?: string } = await res.json();
      if (!res.ok || !data.url) throw new Error("checkout failed");
      window.location.assign(data.url);
    } catch {
      setStatus("error");
    }
  }

  return { status, startCheckout };
}
