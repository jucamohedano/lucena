import { notFound } from "next/navigation";
import type { ReactNode } from "react";

// Local-mode admin is dev-only; remove this guard when GitHub mode lands.
export default function KeystaticLayout({ children }: { children: ReactNode }) {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }
  return children;
}
