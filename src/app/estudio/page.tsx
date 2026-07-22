import { notFound } from "next/navigation";
import { EstudioShell } from "@/components/EstudioShell";
import { getCategorias, getProductos } from "@/lib/content";

// Split-screen editing workbench; development only.
export default async function EstudioPage() {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }
  const [categorias, productos] = await Promise.all([
    getCategorias(),
    getProductos(),
  ]);
  const opciones = [
    { label: "Inicio", path: "/" },
    ...categorias.map((c) => ({ label: c.nombre, path: `/${c.slug}` })),
    ...productos.map((p) => ({
      label: `— ${p.nombre}`,
      path: `/${p.categoria}/${p.slug}`,
    })),
    { label: "El estuche", path: "/estuche" },
    { label: "La cesta", path: "/cesta" },
  ];
  return <EstudioShell opciones={opciones} />;
}
