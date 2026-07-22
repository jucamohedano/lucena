"use client";

import { countItems } from "@/lib/cesta";
import { useCesta } from "@/components/CestaProvider";

export function CestaHeaderLink() {
  const { cesta, openPanel } = useCesta();
  const count = countItems(cesta);

  return (
    <button
      type="button"
      onClick={openPanel}
      className="text-sm text-ink/70 transition-colors hover:text-caramel focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel"
    >
      Cesta{count > 0 ? ` (${count})` : ""}
    </button>
  );
}
