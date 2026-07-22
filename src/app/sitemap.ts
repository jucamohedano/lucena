import type { MetadataRoute } from "next";
import { getCategorias, getPaginas, getProductos } from "@/lib/content";

const BASE_URL = process.env.APP_URL ?? "http://localhost:3000";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [categorias, productos, paginas] = await Promise.all([
    getCategorias(),
    getProductos(),
    getPaginas(),
  ]);

  return [
    { url: `${BASE_URL}/` },
    { url: `${BASE_URL}/estuche` },
    ...categorias.map((categoria) => ({
      url: `${BASE_URL}/${categoria.slug}`,
    })),
    ...productos.map((producto) => ({
      url: `${BASE_URL}/${producto.categoria}/${producto.slug}`,
    })),
    ...paginas.map((pagina) => ({
      url: `${BASE_URL}/${pagina.slug}`,
    })),
  ];
}
