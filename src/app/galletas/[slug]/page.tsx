import { notFound } from "next/navigation";
import { products } from "@/data/products";
import { formatPriceEUR } from "@/lib/format";
import { BuyButton } from "@/components/BuyButton";

export function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }));
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = products.find((p) => p.slug === slug);
  if (!product) notFound();

  return (
    <article className="mx-auto grid max-w-5xl grid-cols-1 gap-12 px-6 py-16 sm:py-24 md:grid-cols-2">
      <div className="border border-line bg-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.image}
          alt={product.name}
          className="aspect-square w-full"
        />
      </div>
      <div className="flex flex-col justify-center">
        <p className="text-sm uppercase tracking-[0.25em] text-caramel">
          Caja de doce galletas
        </p>
        <h1 className="mt-4 font-display text-3xl sm:text-4xl">
          {product.name}
        </h1>
        <p className="mt-6 leading-relaxed text-ink/70">{product.description}</p>
        <p className="mt-8 font-display text-2xl">
          {formatPriceEUR(product.priceCents)}
        </p>
        <BuyButton slug={product.slug} />
        <p className="mt-6 text-xs text-ink/40">
          Pago seguro gestionado por Stripe. Prototipo en modo de pruebas: no
          se realizará ningún cargo real.
        </p>
      </div>
    </article>
  );
}
