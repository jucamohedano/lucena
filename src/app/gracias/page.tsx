import Link from "next/link";
import ClearCestaOnMount from "@/components/ClearCestaOnMount";

export default function Gracias() {
  return (
    <>
      <ClearCestaOnMount />
      <section className="mx-auto max-w-2xl px-6 py-32 text-center">
        <p className="text-sm uppercase tracking-[0.25em] text-caramel">
          Pedido recibido
        </p>
        <h1 className="mt-6 font-display text-4xl">Gracias.</h1>
        <p className="mt-6 leading-relaxed text-ink/70">
          Tu pedido ya está en el obrador. Recibirás un correo de confirmación
          de Stripe con los detalles.
        </p>
        <Link
          href="/"
          className="mt-10 inline-block border border-ink px-8 py-3 text-sm uppercase tracking-widest transition-colors hover:bg-ink hover:text-porcelain focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel"
        >
          Volver a la tienda
        </Link>
      </section>
    </>
  );
}
