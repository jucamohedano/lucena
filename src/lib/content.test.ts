import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  RESERVED_SLUGS,
  getAjustes,
  getCategorias,
  getEstucheContenido,
  getPaginas,
  getProductos,
} from "@/lib/content";

describe("content integrity", () => {
  it("has at least one producto", async () => {
    const productos = await getProductos();
    expect(productos.length).toBeGreaterThanOrEqual(1);
  });

  it("has globally unique slugs across productos, categorias and paginas, none reserved", async () => {
    const [productos, categorias, paginas] = await Promise.all([
      getProductos(),
      getCategorias(),
      getPaginas(),
    ]);
    const slugs = [
      ...productos.map((p) => p.slug),
      ...categorias.map((c) => c.slug),
      ...paginas.map((p) => p.slug),
    ];
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) {
      expect(RESERVED_SLUGS).not.toContain(slug);
    }
  });

  it("has URL-safe slugs across productos, categorias and paginas", async () => {
    const [productos, categorias, paginas] = await Promise.all([
      getProductos(),
      getCategorias(),
      getPaginas(),
    ]);
    const slugs = [
      ...productos.map((p) => p.slug),
      ...categorias.map((c) => c.slug),
      ...paginas.map((p) => p.slug),
    ];
    for (const slug of slugs) {
      expect(slug).toMatch(/^[a-z0-9-]+$/);
    }
  });

  it("every producto has exactly 3 notas and 2-3 ingredientes", async () => {
    const productos = await getProductos();
    for (const p of productos) {
      expect(p.notas).toHaveLength(3);
      expect(p.ingredientes.length).toBeGreaterThanOrEqual(2);
      expect(p.ingredientes.length).toBeLessThanOrEqual(3);
    }
  });

  it("every producto has a positive integer priceCents", async () => {
    const productos = await getProductos();
    for (const p of productos) {
      expect(Number.isInteger(p.priceCents)).toBe(true);
      expect(p.priceCents).toBeGreaterThan(0);
    }
  });

  it("every producto references an existing categoria", async () => {
    const [productos, categorias] = await Promise.all([
      getProductos(),
      getCategorias(),
    ]);
    const categoriaSlugs = new Set(categorias.map((c) => c.slug));
    for (const p of productos) {
      expect(categoriaSlugs.has(p.categoria)).toBe(true);
    }
  });

  it("every producto image file exists on disk", async () => {
    const productos = await getProductos();
    for (const p of productos) {
      expect(existsSync(join(process.cwd(), "public", p.imagen))).toBe(true);
    }
  });

  it("every producto has non-empty sensorial, descripcion and formato", async () => {
    const productos = await getProductos();
    for (const p of productos) {
      expect(p.sensorial.length).toBeGreaterThan(0);
      expect(p.descripcion.length).toBeGreaterThan(0);
      expect(p.formato.length).toBeGreaterThan(0);
    }
  });

  it("has at least one categoria", async () => {
    const categorias = await getCategorias();
    expect(categorias.length).toBeGreaterThanOrEqual(1);
  });

  it("categorias are sorted by orden", async () => {
    const categorias = await getCategorias();
    const ordenes = categorias.map((c) => c.orden);
    const sorted = [...ordenes].sort((a, b) => a - b);
    expect(ordenes).toEqual(sorted);
  });

  it("prices the estuche strictly above every producto", async () => {
    const [productos, estuche] = await Promise.all([
      getProductos(),
      getEstucheContenido(),
    ]);
    for (const p of productos) {
      expect(estuche.precioCents).toBeGreaterThan(p.priceCents);
    }
  });

  it("has positive envio fields in ajustes", async () => {
    const ajustes = await getAjustes();
    expect(ajustes.envioCents).toBeGreaterThan(0);
    expect(ajustes.gratisDesdeCents).toBeGreaterThan(0);
  });

  it("has the estuche illustration", () => {
    expect(
      existsSync(join(process.cwd(), "public", "galletas", "estuche.svg")),
    ).toBe(true);
  });

  it("has the páginas the footer links to (aviso-legal, privacidad, condiciones-de-venta)", async () => {
    const paginas = await getPaginas();
    const slugs = paginas.map((p) => p.slug);
    expect(slugs).toEqual(
      expect.arrayContaining([
        "aviso-legal",
        "privacidad",
        "condiciones-de-venta",
      ]),
    );
  });
});
