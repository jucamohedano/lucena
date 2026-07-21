import { products } from "@/data/products";
import { ProductCard } from "@/components/ProductCard";

export default function Home() {
  return (
    <>
      <section className="mx-auto max-w-5xl px-6 pb-20 pt-24 sm:pt-32">
        <p className="text-sm uppercase tracking-[0.25em] text-caramel">
          Obrador artesano · Lucena
        </p>
        <h1 className="mt-6 max-w-3xl font-display text-4xl leading-tight sm:text-6xl">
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
      </section>

      <section className="border-y border-line bg-white">
        <div className="mx-auto max-w-5xl px-6 py-20">
          <h2 className="font-display text-2xl sm:text-3xl">Nuestra historia</h2>
          <p className="mt-6 max-w-2xl leading-relaxed text-ink/70">
            Todo empezó en una cocina de Lucena, con un horno pequeño y una
            receta heredada. Hoy seguimos haciendo cada galleta igual que el
            primer día: a mano, en tandas pequeñas y con ingredientes que
            elegimos uno a uno. No sabemos hacerlas más rápido. Sabemos
            hacerlas mejor.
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
    </>
  );
}
