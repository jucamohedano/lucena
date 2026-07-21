import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  ESTUCHE_PRICE_CENTS,
  ESTUCHE_SIZE,
  FICHA,
  products,
} from "@/data/products";

describe("products catalog", () => {
  it("has 6 products", () => {
    expect(products).toHaveLength(6);
  });

  it("has unique slugs", () => {
    const slugs = products.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("has URL-safe slugs", () => {
    for (const p of products) {
      expect(p.slug).toMatch(/^[a-z0-9-]+$/);
    }
  });

  it("has positive integer prices in cents", () => {
    for (const p of products) {
      expect(Number.isInteger(p.priceCents)).toBe(true);
      expect(p.priceCents).toBeGreaterThan(0);
    }
  });

  it("points every image at an existing file under public/", () => {
    for (const p of products) {
      expect(existsSync(join(process.cwd(), "public", p.image))).toBe(true);
    }
  });

  it("has a sensory line, exactly 3 notes, and 2-3 ingredients per product", () => {
    for (const p of products) {
      expect(p.sensory.length).toBeGreaterThan(0);
      expect(p.notes).toHaveLength(3);
      expect(p.ingredients.length).toBeGreaterThanOrEqual(2);
      expect(p.ingredients.length).toBeLessThanOrEqual(3);
    }
  });

  it("prices the estuche strictly above every single-variety box", () => {
    expect(ESTUCHE_SIZE).toBe(12);
    for (const p of products) {
      expect(ESTUCHE_PRICE_CENTS).toBeGreaterThan(p.priceCents);
    }
  });

  it("has the estuche illustration", () => {
    expect(
      existsSync(join(process.cwd(), "public", "galletas", "estuche.svg")),
    ).toBe(true);
  });

  it("has shared ficha facts", () => {
    expect(FICHA.length).toBeGreaterThanOrEqual(3);
    for (const f of FICHA) {
      expect(f.label.length).toBeGreaterThan(0);
      expect(f.value.length).toBeGreaterThan(0);
    }
  });
});
