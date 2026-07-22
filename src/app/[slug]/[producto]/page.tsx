import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { BuyButton } from "@/components/BuyButton";
import { formatPriceEUR } from "@/lib/format";
import { getProducto, getProductos } from "@/lib/content";

// Shared craft facts shown on every product page — not content-managed,
// deliberately hardcoded here (matches the estuche teaser's "static feature
// copy" pattern).
const FICHA = [
  { label: "Reposo de la masa", value: "24 horas" },
  { label: "Horneado", value: "En lotes de 40" },
  { label: "Ingredientes", value: "7, nada más" },
] as const;

export async function generateStaticParams() {
  const productos = await getProductos();
  return productos.map((p) => ({ slug: p.categoria, producto: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; producto: string }>;
}): Promise<Metadata> {
  const { slug, producto } = await params;
  const product = await getProducto(producto);
  if (!product || product.categoria !== slug) return {};

  return {
    title: `${product.nombre} — Lucena`,
    description: product.sensorial,
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string; producto: string }>;
}) {
  const { slug, producto } = await params;
  const product = await getProducto(producto);
  if (!product || product.categoria !== slug) notFound();

  return (
    <article className="mx-auto grid max-w-5xl grid-cols-1 gap-12 px-6 py-16 sm:py-24 md:grid-cols-2">
      <div className="border border-line bg-white">
        <Image
          src={product.imagen}
          alt={product.nombre}
          width={800}
          height={800}
          sizes="(min-width: 768px) 50vw, 100vw"
          className="aspect-square w-full"
        />
      </div>
      <div className="flex flex-col justify-center">
        <p className="text-sm uppercase tracking-[0.25em] text-caramel">
          {product.formato}
        </p>
        <h1 className="mt-4 font-display text-3xl sm:text-4xl">{product.nombre}</h1>
        <p className="mt-4 font-display text-lg italic text-ink/70">
          {product.sensorial}
        </p>
        <ul className="mt-4 flex flex-wrap gap-2">
          {product.notas.map((note) => (
            <li
              key={note}
              className="rounded-full border border-burdeos/40 px-3 py-1 text-xs text-burdeos"
            >
              {note}
            </li>
          ))}
        </ul>
        {product.disponible ? (
          <>
            <p className="mt-8 font-display text-2xl">
              {formatPriceEUR(product.priceCents)}
            </p>
            <p className="text-xs text-ink/70">IVA incluido</p>
            <BuyButton slug={product.slug} />
          </>
        ) : (
          <p className="mt-8 font-display text-xl text-burdeos">
            Agotado — vuelve pronto.
          </p>
        )}
        <dl className="mt-10 grid grid-cols-1 gap-4 border-y border-line py-6 sm:grid-cols-3">
          {FICHA.map((f) => (
            <div key={f.label}>
              <dt className="text-xs uppercase tracking-widest text-ink/70">
                {f.label}
              </dt>
              <dd className="mt-1 text-sm">{f.value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-6 leading-relaxed text-ink/70">{product.descripcion}</p>
        <h2 className="mt-8 text-sm uppercase tracking-[0.25em] text-burdeos">
          Ingredientes con nombre propio
        </h2>
        <ul className="mt-3 space-y-2">
          {product.ingredientes.map((line) => (
            <li key={line} className="text-sm leading-relaxed text-ink/70">
              {line}
            </li>
          ))}
        </ul>
        <p className="mt-8 text-xs text-ink/70">
          Pago seguro gestionado por Stripe. Prototipo en modo de pruebas: no
          se realizará ningún cargo real.
        </p>
      </div>
    </article>
  );
}
