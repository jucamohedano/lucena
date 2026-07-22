import Link from "next/link";
import { products } from "@/data/products";
import { ProductCard } from "@/components/ProductCard";

export default function Home() {
  return (
    <>
      <section className="overflow-hidden">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-6 pb-20 pt-20 sm:pt-24 md:grid-cols-[3fr_2fr]">
          <div className="hero-enter">
            <p className="text-sm uppercase tracking-[0.25em] text-caramel">
              Obrador artesano · Lucena
            </p>
            <h1 className="mt-6 font-display text-5xl leading-[1.05] sm:text-7xl">
              Las mejores galletas del mundo se hacen a mano.
            </h1>
            <p className="mt-6 max-w-xl text-lg text-ink/70">
              Pequeñas tandas, ingredientes nobles y el tiempo que cada receta
              merece. Sin atajos, sin conservantes, sin prisa.
            </p>
            <a
              href="#coleccion"
              className="mt-10 inline-block border border-ink px-8 py-3 text-sm uppercase tracking-widest transition-colors hover:bg-ink hover:text-porcelain focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel"
            >
              Ver la colección
            </a>
          </div>
          <div className="hero-enter-late hidden md:block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/galletas/almendra-y-miel.svg"
              alt=""
              aria-hidden="true"
              className="w-full translate-x-16 scale-150"
            />
          </div>
        </div>
      </section>

      <p className="border-y border-line py-4 text-center text-sm uppercase tracking-[0.3em] text-ink/60">
        Hechas a mano · Lotes pequeños · Sin conservantes
      </p>

      <section className="bg-white">
        <div className="mx-auto max-w-5xl px-6 py-20">
          <h2 className="font-display text-2xl sm:text-3xl">Nuestra historia</h2>
          <p className="mt-6 max-w-2xl leading-relaxed text-ink/70">
            Todo empezó en una cocina de Lucena, con un horno pequeño y una
            receta heredada. Hoy seguimos haciendo cada galleta igual que el
            primer día: a mano, en tandas pequeñas y con ingredientes que
            elegimos uno a uno. No sabemos hacerlas más rápido. Sabemos
            hacerlas mejor.
          </p>
          <p className="mt-8 max-w-2xl font-display text-xl text-burdeos">
            «Empecé horneando en la cocina de mi madre, en Lucena. Horneamos
            dos veces por semana; cuando se acaba, se acaba.»
          </p>
        </div>
      </section>

      <section id="coleccion" className="mx-auto max-w-5xl scroll-mt-16 px-6 py-20">
        <h2 className="font-display text-2xl sm:text-3xl">La colección</h2>
        <div className="mt-10 grid grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <ProductCard key={product.slug} product={product} />
          ))}
        </div>
      </section>

      <section className="bg-burdeos text-porcelain">
        <div className="mx-auto grid max-w-5xl grid-cols-1 items-center gap-10 px-6 py-20 md:grid-cols-2">
          <div>
            <p className="text-sm uppercase tracking-[0.25em] text-porcelain/70">
              El estuche
            </p>
            <h2 className="mt-4 font-display text-3xl sm:text-4xl">
              Doce galletas, a tu gusto.
            </h2>
            <p className="mt-4 max-w-md text-porcelain/80">
              Elige entre las seis recetas y compón tu propio estuche. Para
              regalar, o para no compartir.
            </p>
            <Link
              href="/estuche"
              className="mt-8 inline-block border border-porcelain px-8 py-3 text-sm uppercase tracking-widest transition-colors hover:bg-porcelain hover:text-burdeos focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-porcelain"
            >
              Crea tu estuche
            </Link>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/galletas/estuche.svg"
            alt=""
            aria-hidden="true"
            className="w-full max-w-sm justify-self-center"
          />
        </div>
      </section>
    </>
  );
}
