import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { products } from "@/data/products";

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
});
