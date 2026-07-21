import { describe, expect, it } from "vitest";
import { formatPriceEUR } from "@/lib/format";

describe("formatPriceEUR", () => {
  it("formats cents as Spanish euros", () => {
    // es-ES formatting uses a non-breaking space before the symbol
    expect(formatPriceEUR(1400)).toMatch(/^14,00\s€$/u);
  });

  it("formats amounts with cents", () => {
    expect(formatPriceEUR(1650)).toMatch(/^16,50\s€$/u);
  });
});
