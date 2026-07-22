// Server-only module: reads content from disk via `createReader`, so it must
// only be imported from server components, route handlers, or tests (never
// from client components). Deliberately does not import the `server-only`
// marker package: its default export condition throws outside a
// `react-server` resolve condition, which breaks these integrity tests when
// run under plain Node (vitest).
import { cache } from "react";
import { createReader } from "@keystatic/core/reader";
import keystaticConfig from "../../keystatic.config";

export type Producto = {
  slug: string;
  nombre: string;
  categoria: string;
  descripcion: string;
  sensorial: string;
  notas: string[];
  ingredientes: string[];
  priceCents: number;
  imagen: string; // full public path
  disponible: boolean;
  formato: string;
};

export type Categoria = {
  slug: string;
  nombre: string;
  descripcion: string;
  orden: number;
  mostrarEnMenu: boolean;
};

export type Pagina = {
  slug: string;
  titulo: string;
  mostrarEnMenu: boolean;
  contenido: unknown;
};

export const RESERVED_SLUGS = [
  "estuche",
  "cesta",
  "gracias",
  "cancelado",
  "keystatic",
  "api",
  "estudio",
];

const reader = createReader(process.cwd(), keystaticConfig);

/**
 * The migration (B2) stored `imagen` as a bare filename (e.g. "pistacho.svg"),
 * while Keystatic's admin UI writes the full public path with a slug directory
 * (e.g. "/images/productos/pistacho/pistacho.svg"). Normalize both shapes into
 * a usable public path.
 */
function normalizeImagePath(imagen: string): string {
  if (imagen.startsWith("/")) {
    return imagen;
  }
  return `/images/productos/${imagen}`;
}

export const getProductos = cache(async (): Promise<Producto[]> => {
  const entries = await reader.collections.productos.all();
  return entries.map(({ slug, entry }) => ({
    slug,
    nombre: entry.nombre,
    categoria: entry.categoria ?? "",
    descripcion: entry.descripcion ?? "",
    sensorial: entry.sensorial ?? "",
    notas: [...(entry.notas ?? [])],
    ingredientes: [...(entry.ingredientes ?? [])],
    priceCents: entry.precioCents ?? 0,
    imagen: normalizeImagePath(entry.imagen ?? ""),
    disponible: entry.disponible,
    formato: entry.formato ?? "",
  }));
});

export const getProducto = cache(
  async (slug: string): Promise<Producto | undefined> => {
    const productos = await getProductos();
    return productos.find((p) => p.slug === slug);
  },
);

export const getCategorias = cache(async (): Promise<Categoria[]> => {
  const entries = await reader.collections.categorias.all();
  return entries
    .map(({ slug, entry }) => ({
      slug,
      nombre: entry.nombre,
      descripcion: entry.descripcion ?? "",
      orden: entry.orden ?? 0,
      mostrarEnMenu: entry.mostrarEnMenu,
    }))
    .sort((a, b) => a.orden - b.orden);
});

export const getPaginas = cache(async (): Promise<Pagina[]> => {
  const entries = await reader.collections.paginas.all();
  // `contenido` is a `fields.document()` field: the reader exposes it as a
  // lazy `() => Promise<DocumentElement[]>` (its content lives in a sibling
  // `contenido.mdoc` file), so it must be awaited rather than assigned
  // directly — otherwise callers receive the function itself, not the
  // parsed document.
  return Promise.all(
    entries.map(async ({ slug, entry }) => ({
      slug,
      titulo: entry.titulo,
      mostrarEnMenu: entry.mostrarEnMenu,
      contenido: await entry.contenido(),
    })),
  );
});

export const getInicio = cache(async () => {
  return reader.singletons.inicio.readOrThrow();
});

export const getEstucheContenido = cache(async () => {
  return reader.singletons.estuche.readOrThrow();
});

export const getResultado = cache(async () => {
  return reader.singletons.resultado.readOrThrow();
});

export const getAjustes = cache(async () => {
  return reader.singletons.ajustes.readOrThrow();
});
