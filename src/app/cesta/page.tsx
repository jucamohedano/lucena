import type { Metadata } from "next";
import { CestaPage } from "@/components/CestaPage";

export const metadata: Metadata = {
  title: "Tu cesta — Lucena",
  description: "Revisa y ajusta tu cesta antes de finalizar la compra.",
};

export default function Page() {
  return <CestaPage />;
}
