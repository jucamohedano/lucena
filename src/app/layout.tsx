import type { Metadata } from "next";
import { Prata, Work_Sans } from "next/font/google";
import Link from "next/link";
import { CestaHeaderLink } from "@/components/CestaHeaderLink";
import { CestaPanel } from "@/components/CestaPanel";
import { CestaProvider } from "@/components/CestaProvider";
import type { CatalogProduct } from "@/lib/checkout";
import { getEstucheContenido, getProductos } from "@/lib/content";
import "./globals.css";

const prata = Prata({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-prata",
});

const workSans = Work_Sans({
  subsets: ["latin"],
  variable: "--font-worksans",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL ?? "http://localhost:3000"),
  title: "Lucena — Galletas artesanas hechas a mano",
  description:
    "Obrador artesano de galletas en Lucena. Ingredientes nobles, manos expertas y recetas de siempre.",
  openGraph: {
    title: "Lucena — Galletas artesanas hechas a mano",
    description:
      "Hechas a mano, en lotes pequeños, sin conservantes. Elige tu receta o crea tu propio estuche de doce.",
    type: "website",
    locale: "es_ES",
  },
  twitter: {
    card: "summary_large_image",
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [productos, estuche] = await Promise.all([
    getProductos(),
    getEstucheContenido(),
  ]);
  const catalog: CatalogProduct[] = productos.map((p) => ({
    slug: p.slug,
    name: p.nombre,
    description: p.descripcion,
    priceCents: p.priceCents,
  }));

  return (
    <html lang="es" className={`${prata.variable} ${workSans.variable}`}>
      <body className="bg-porcelain font-body text-ink antialiased">
        <CestaProvider catalog={catalog} estuchePriceCents={estuche.precioCents ?? 0}>
          <header className="border-b border-line">
            <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
              <Link
                href="/"
                className="font-display text-xl tracking-wide focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel"
              >
                Lucena
              </Link>
              <nav className="flex items-center gap-6">
                <Link
                  href="/estuche"
                  className="text-sm text-ink/70 transition-colors hover:text-caramel focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel"
                >
                  Crea tu estuche
                </Link>
                <Link
                  href="/#coleccion"
                  className="text-sm text-ink/70 transition-colors hover:text-caramel focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-caramel"
                >
                  La colección
                </Link>
                <CestaHeaderLink />
              </nav>
            </div>
          </header>
          <main>{children}</main>
          <footer className="bg-burdeos">
            <div className="mx-auto max-w-5xl px-6 py-10 text-sm text-porcelain/70">
              <p>Lucena — obrador artesano. Hecho a mano, en pequeñas tandas.</p>
            </div>
          </footer>
          <CestaPanel />
        </CestaProvider>
      </body>
    </html>
  );
}
