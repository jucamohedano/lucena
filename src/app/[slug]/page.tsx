import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DocumentRenderer, type DocumentRendererProps } from "@keystatic/core/renderer";
import { ProductCard } from "@/components/ProductCard";
import { getCategorias, getPaginas, getProductos } from "@/lib/content";

export async function generateStaticParams() {
  const [categorias, paginas] = await Promise.all([
    getCategorias(),
    getPaginas(),
  ]);
  return [
    ...categorias.map((c) => ({ slug: c.slug })),
    ...paginas.map((p) => ({ slug: p.slug })),
  ];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const [categorias, paginas] = await Promise.all([
    getCategorias(),
    getPaginas(),
  ]);

  const categoria = categorias.find((c) => c.slug === slug);
  if (categoria) {
    return {
      title: `${categoria.nombre} — Lucena`,
      description: categoria.descripcion,
    };
  }

  const pagina = paginas.find((p) => p.slug === slug);
  if (pagina) {
    return { title: `${pagina.titulo} — Lucena` };
  }

  return {};
}

export default async function SlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [categorias, paginas] = await Promise.all([
    getCategorias(),
    getPaginas(),
  ]);

  const categoria = categorias.find((c) => c.slug === slug);
  if (categoria) {
    const productos = await getProductos();
    const items = productos.filter((p) => p.categoria === categoria.slug);
    return (
      <section className="mx-auto max-w-5xl px-6 py-16 sm:py-24">
        <h1 className="font-display text-4xl sm:text-5xl">{categoria.nombre}</h1>
        <p className="mt-4 max-w-xl text-ink/70">{categoria.descripcion}</p>
        <div className="mt-10 grid grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((product) => (
            <ProductCard key={product.slug} product={product} />
          ))}
        </div>
      </section>
    );
  }

  const pagina = paginas.find((p) => p.slug === slug);
  if (pagina) {
    return (
      <section className="mx-auto max-w-3xl px-6 py-16 sm:py-24">
        <h1 className="font-display text-4xl sm:text-5xl">{pagina.titulo}</h1>
        <div className="content-document mt-10">
          <DocumentRenderer
            document={pagina.contenido as DocumentRendererProps["document"]}
          />
        </div>
      </section>
    );
  }

  notFound();
}
