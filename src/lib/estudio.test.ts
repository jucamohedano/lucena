import { describe, expect, it } from "vitest";
import { decidirCambio, seleccionado } from "@/lib/estudio";

const opciones = [
  { label: "Inicio", path: "/" },
  { label: "Galletas", path: "/galletas" },
];

describe("seleccionado", () => {
  it("picks actual when it is one of the listed options", () => {
    expect(seleccionado(opciones, "/", "/galletas")).toBe("/galletas");
  });

  it("falls back to src when actual is not listed", () => {
    expect(seleccionado(opciones, "/", "/galletas/mantequilla")).toBe("/");
  });
});

describe("decidirCambio", () => {
  it("remonta when the new value differs from src", () => {
    expect(decidirCambio("/galletas", "/", "/")).toEqual({ tipo: "remontar" });
  });

  it("navega when the value matches src but the preview is elsewhere", () => {
    expect(decidirCambio("/", "/", "/galletas")).toEqual({ tipo: "navegar" });
  });

  it("ignora when the value matches src and actual is already there", () => {
    expect(decidirCambio("/", "/", "/")).toEqual({ tipo: "ignorar" });
  });
});
