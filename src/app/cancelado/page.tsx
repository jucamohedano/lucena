import Link from "next/link";
import { getResultado } from "@/lib/content";

export default async function Cancelado() {
  const resultado = await getResultado();

  return (
    <section className="mx-auto max-w-2xl px-6 py-32 text-center">
      <h1 className="font-display text-4xl">{resultado.canceladoTitulo}</h1>
      <p className="mt-6 leading-relaxed text-ink/70">
        {resultado.canceladoTexto}
      </p>
      <Link
        href="/"
        className="mt-10 inline-block border border-ink px-8 py-3 text-sm uppercase tracking-widest transition-colors hover:bg-ink hover:text-porcelain focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel"
      >
        Volver a la tienda
      </Link>
    </section>
  );
}
