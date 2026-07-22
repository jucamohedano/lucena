import { ESTUCHE_PRICE_CENTS, type Product } from "@/data/products";
import { MAX_QUANTITY } from "@/lib/checkout";

export type CestaLine =
  | { kind: "producto"; slug: string; quantity: number }
  | { kind: "estuche"; mix: Record<string, number> };

export type Cesta = { v: 1; lines: CestaLine[] };

export function emptyCesta(): Cesta {
  return { v: 1, lines: [] };
}

export function addProduct(cesta: Cesta, slug: string, quantity: number): Cesta {
  const existing = cesta.lines.findIndex(
    (l) => l.kind === "producto" && l.slug === slug,
  );
  if (existing >= 0) {
    const line = cesta.lines[existing] as Extract<CestaLine, { kind: "producto" }>;
    const merged = Math.min(MAX_QUANTITY, line.quantity + quantity);
    const lines = [...cesta.lines];
    lines[existing] = { ...line, quantity: merged };
    return { v: 1, lines };
  }
  return {
    v: 1,
    lines: [
      ...cesta.lines,
      { kind: "producto", slug, quantity: Math.min(MAX_QUANTITY, quantity) },
    ],
  };
}

export function addEstuche(cesta: Cesta, mix: Record<string, number>): Cesta {
  return { v: 1, lines: [...cesta.lines, { kind: "estuche", mix }] };
}

export function removeLine(cesta: Cesta, index: number): Cesta {
  if (index < 0 || index >= cesta.lines.length) return cesta;
  return { v: 1, lines: cesta.lines.filter((_, i) => i !== index) };
}

export function setQuantity(cesta: Cesta, index: number, quantity: number): Cesta {
  const line = cesta.lines[index];
  if (!line || line.kind !== "producto") return cesta;
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
    return cesta;
  }
  const lines = [...cesta.lines];
  lines[index] = { ...line, quantity };
  return { v: 1, lines };
}

export function countItems(cesta: Cesta): number {
  return cesta.lines.reduce(
    (sum, l) => sum + (l.kind === "producto" ? l.quantity : 1),
    0,
  );
}

export function totalCents(cesta: Cesta, catalog: Product[]): number {
  return cesta.lines.reduce((sum, l) => {
    if (l.kind === "estuche") return sum + ESTUCHE_PRICE_CENTS;
    const product = catalog.find((p) => p.slug === l.slug);
    return product ? sum + product.priceCents * l.quantity : sum;
  }, 0);
}

export function parseStoredCesta(raw: string | null): Cesta {
  if (!raw) return emptyCesta();
  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      (parsed as { v?: unknown }).v !== 1 ||
      !Array.isArray((parsed as { lines?: unknown }).lines)
    ) {
      return emptyCesta();
    }
    const lines = (parsed as { lines: unknown[] }).lines.filter(
      (l): l is CestaLine => {
        if (typeof l !== "object" || l === null) return false;
        const line = l as Record<string, unknown>;
        if (line.kind === "producto") {
          return (
            typeof line.slug === "string" &&
            typeof line.quantity === "number" &&
            Number.isInteger(line.quantity) &&
            line.quantity >= 1 &&
            line.quantity <= MAX_QUANTITY
          );
        }
        if (line.kind === "estuche") {
          return (
            typeof line.mix === "object" &&
            line.mix !== null &&
            !Array.isArray(line.mix)
          );
        }
        return false;
      },
    );
    if (lines.length !== (parsed as { lines: unknown[] }).lines.length) {
      return emptyCesta();
    }
    return { v: 1, lines };
  } catch {
    return emptyCesta();
  }
}
