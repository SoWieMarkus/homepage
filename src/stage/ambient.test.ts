import { describe, expect, it } from "vitest";
import { AMBIENT, hexToRgb, mixAmbient, mixHex } from "./ambient";

/** WCAG relative luminance. */
function luminance(hex: string) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio. */
function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].toSorted((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

describe("ambient", () => {
  it("mixes colours", () => {
    expect(mixHex("#000000", "#ffffff", 0.5)).toBe("#808080");
    expect(mixAmbient("phone", "bike", 1)).toEqual(AMBIENT.bike);
  });

  it("keeps text and accents readable on every chapter background", () => {
    for (const amb of Object.values(AMBIENT)) {
      expect(contrast("#6f8a9a", amb.bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(amb.accent, amb.bg)).toBeGreaterThanOrEqual(4.5);
    }
  });
});
