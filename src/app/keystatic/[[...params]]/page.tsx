import { notFound } from "next/navigation";
import { KeystaticApp } from "./keystatic-app";

// Local-mode admin is dev-only; remove this guard when GitHub mode lands.
// The guard lives in the page (not the layout) because notFound() is not
// supported from a layout's own render.
export default function KeystaticPage() {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }
  return <KeystaticApp />;
}
