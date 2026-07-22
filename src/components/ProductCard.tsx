import Image from "next/image";
import Link from "next/link";
import type { Producto } from "@/lib/content";
import { formatPriceEUR } from "@/lib/format";

export function ProductCard({ product }: { product: Producto }) {
  return (
    <Link
      href={`/${product.categoria}/${product.slug}`}
      className="group block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel"
    >
      <div className="overflow-hidden border border-line bg-white">
        <Image
          src={product.imagen}
          alt={product.nombre}
          width={800}
          height={800}
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="aspect-square w-full transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </div>
      <div className="mt-4 flex items-baseline justify-between gap-4">
        <h3 className="font-display text-lg">{product.nombre}</h3>
        <div className="flex items-center gap-2">
          {!product.disponible && (
            <span className="rounded-full border border-burdeos/40 px-3 py-1 text-xs text-burdeos">
              Agotado
            </span>
          )}
          <p className="text-sm text-ink/60">{formatPriceEUR(product.priceCents)}</p>
        </div>
      </div>
      <p className="mt-1 text-sm italic text-ink/60">{product.sensorial}</p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {product.notas.map((note) => (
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
