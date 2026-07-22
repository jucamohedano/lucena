export type Opcion = { label: string; path: string };

// Which option the selector should display.
export function seleccionado(opciones: Opcion[], src: string, actual: string): string {
  return opciones.some((o) => o.path === actual) ? actual : src;
}

export type CambioDeSeleccion =
  | { tipo: "remontar" } // change iframe src/key
  | { tipo: "navegar" } // same src, but preview is elsewhere: navigate imperatively
  | { tipo: "ignorar" }; // nothing to do

export function decidirCambio(valor: string, src: string, actual: string): CambioDeSeleccion {
  if (valor !== src) return { tipo: "remontar" };
  if (actual !== src) return { tipo: "navegar" };
  return { tipo: "ignorar" };
}
