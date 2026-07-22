import { Analytics } from "@vercel/analytics/next";
import type { Metadata } from "next";
import { Prata, Work_Sans } from "next/font/google";
import { EstudioBridge } from "@/components/EstudioBridge";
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

// Minimal root: fonts, tokens, analytics. The shop chrome lives in the
// (tienda) route group so the Keystatic admin renders without it.
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className={`${prata.variable} ${workSans.variable}`}>
      <body className="bg-porcelain font-body text-ink antialiased">
        {children}
        {process.env.NODE_ENV === "development" ? <EstudioBridge /> : null}
        <Analytics />
      </body>
    </html>
  );
}
