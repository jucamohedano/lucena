import Link from "next/link";
import type { Product } from "@/data/products";
import { formatPriceEUR } from "@/lib/format";

export function ProductCard({ product }: { product: Product }) {
  return (
    <Link
      href={`/galletas/${product.slug}`}
      className="group block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel"
    >
      <div className="overflow-hidden border border-line bg-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.image}
          alt={product.name}
          className="aspect-square w-full transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </div>
      <div className="mt-4 flex items-baseline justify-between gap-4">
        <h3 className="font-display text-lg">{product.name}</h3>
        <p className="text-sm text-ink/60">{formatPriceEUR(product.priceCents)}</p>
      </div>
      <p className="mt-1 text-sm italic text-ink/60">{product.sensory}</p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {product.notes.map((note) => (
          <li
            key={note}
            className="rounded-full border border-burdeos/40 px-3 py-1 text-xs text-burdeos"
          >
            {note}
          </li>
        ))}
      </ul>
    </Link>
  );
}
