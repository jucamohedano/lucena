import type { Metadata } from "next";
import { EstucheBuilder } from "@/components/EstucheBuilder";

export const metadata: Metadata = {
  title: "Crea tu estuche — Lucena",
  description:
    "Compón tu propio estuche de doce galletas artesanas eligiendo entre nuestras seis recetas.",
};

export default function EstuchePage() {
  return (
    <section className="mx-auto max-w-3xl px-6 py-16 sm:py-24">
      <p className="text-sm uppercase tracking-[0.25em] text-caramel">
        El estuche
      </p>
      <h1 className="mt-4 font-display text-4xl sm:text-5xl">
        Doce galletas, a tu gusto.
      </h1>
      <p className="mt-4 max-w-xl text-ink/70">
        Elige entre las seis recetas hasta completar las doce. Nosotros lo
        envolvemos como merece.
      </p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/galletas/estuche.svg"
        alt=""
        aria-hidden="true"
        className="mx-auto mt-10 w-full max-w-xs"
      />
      <h2 className="sr-only">Las recetas</h2>
      <div className="mt-10">
        <EstucheBuilder />
      </div>
    </section>
  );
}
