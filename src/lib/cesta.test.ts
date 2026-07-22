import { describe, expect, it } from "vitest";
import { MAX_QUANTITY, type CatalogProduct } from "@/lib/checkout";
import {
  addEstuche,
  addProduct,
  countItems,
  emptyCesta,
  parseStoredCesta,
  removeLine,
  setQuantity,
  totalCents,
} from "@/lib/cesta";

const ESTUCHE_PRICE_CENTS = 1750;

const catalog: CatalogProduct[] = [
  {
    slug: "almendra-y-miel",
    name: "Almendra y Miel",
    description: "Galleta de prueba.",
    priceCents: 1400,
    disponible: true,
  },
  {
    slug: "chocolate-70",
    name: "Chocolate 70%",
    description: "Galleta de prueba.",
    priceCents: 1500,
    disponible: true,
  },
  {
    slug: "pistacho",
    name: "Pistacho",
    description: "Galleta de prueba.",
    priceCents: 1650,
    disponible: true,
  },
];

const slugA = catalog[0].slug;
const slugB = catalog[1].slug;
const mix = { [slugA]: 12 };

describe("cesta logic", () => {
  it("starts empty", () => {
    expect(emptyCesta()).toEqual({ v: 1, lines: [] });
    expect(countItems(emptyCesta())).toBe(0);
  });

  it("adds a product line", () => {
    const c = addProduct(emptyCesta(), slugA, 2);
    expect(c.lines).toEqual([{ kind: "producto", slug: slugA, quantity: 2 }]);
    expect(countItems(c)).toBe(2);
  });

  it("merges same-slug additions and caps at MAX_QUANTITY", () => {
    let c = addProduct(emptyCesta(), slugA, 6);
    c = addProduct(c, slugA, 6);
    expect(c.lines).toEqual([
      { kind: "producto", slug: slugA, quantity: MAX_QUANTITY },
    ]);
  });

  it("keeps different slugs as separate lines", () => {
    const c = addProduct(addProduct(emptyCesta(), slugA, 1), slugB, 3);
    expect(c.lines).toHaveLength(2);
    expect(countItems(c)).toBe(4);
  });

  it("never merges estuches and counts each as one box", () => {
    const c = addEstuche(addEstuche(emptyCesta(), mix), mix);
    expect(c.lines).toHaveLength(2);
    expect(countItems(c)).toBe(2);
  });

  it("removes a line by index and ignores bad indices", () => {
    const c = addProduct(emptyCesta(), slugA, 1);
    expect(removeLine(c, 0).lines).toEqual([]);
    expect(removeLine(c, 5)).toEqual(c);
    expect(removeLine(c, -1)).toEqual(c);
  });

  it("sets quantity within 1..MAX_QUANTITY and ignores estuche/bad targets", () => {
    const c = addProduct(emptyCesta(), slugA, 2);
    expect(setQuantity(c, 0, 5).lines[0]).toEqual({
      kind: "producto",
      slug: slugA,
      quantity: 5,
    });
    expect(setQuantity(c, 0, 0)).toEqual(c);
    expect(setQuantity(c, 0, MAX_QUANTITY + 1)).toEqual(c);
    const e = addEstuche(emptyCesta(), mix);
    expect(setQuantity(e, 0, 3)).toEqual(e);
  });

  it("totals products by catalog price and estuches at the given price", () => {
    let c = addProduct(emptyCesta(), slugA, 2);
    c = addEstuche(c, mix);
    expect(totalCents(c, catalog, ESTUCHE_PRICE_CENTS)).toBe(
      catalog[0].priceCents * 2 + ESTUCHE_PRICE_CENTS,
    );
  });

  it("parses stored JSON and resets anything invalid", () => {
    const good = JSON.stringify(addProduct(emptyCesta(), slugA, 2));
    expect(parseStoredCesta(good).lines).toHaveLength(1);
    for (const bad of [null, "nonsense", "{}", '{"v":9,"lines":[]}', '{"v":1,"lines":[{"kind":"x"}]}']) {
      expect(parseStoredCesta(bad as string | null)).toEqual(emptyCesta());
    }
  });
});
