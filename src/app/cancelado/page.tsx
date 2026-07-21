import Link from "next/link";

export default function Cancelado() {
  return (
    <section className="mx-auto max-w-2xl px-6 py-32 text-center">
      <h1 className="font-display text-4xl">Pago cancelado</h1>
      <p className="mt-6 leading-relaxed text-ink/70">
        No se ha realizado ningún cargo. Tus galletas te seguirán esperando.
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
