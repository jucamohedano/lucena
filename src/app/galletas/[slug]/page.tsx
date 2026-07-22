import { notFound } from "next/navigation";
import { products, FICHA } from "@/data/products";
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
        <img src={product.image} alt={product.name} className="aspect-square w-full" />
      </div>
      <div className="flex flex-col justify-center">
        <p className="text-sm uppercase tracking-[0.25em] text-caramel">
          El estuche de doce
        </p>
        <h1 className="mt-4 font-display text-3xl sm:text-4xl">{product.name}</h1>
        <p className="mt-4 font-display text-lg italic text-ink/70">
          {product.sensory}
        </p>
        <ul className="mt-4 flex flex-wrap gap-2">
          {product.notes.map((note) => (
            <li
              key={note}
              className="rounded-full border border-burdeos/40 px-3 py-1 text-xs text-burdeos"
            >
              {note}
            </li>
          ))}
        </ul>
        <p className="mt-8 font-display text-2xl">
          {formatPriceEUR(product.priceCents)}
        </p>
        <BuyButton slug={product.slug} />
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
        <p className="mt-6 leading-relaxed text-ink/70">{product.description}</p>
        <h2 className="mt-8 text-sm uppercase tracking-[0.25em] text-burdeos">
          Ingredientes con nombre propio
        </h2>
        <ul className="mt-3 space-y-2">
          {product.ingredients.map((line) => (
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
