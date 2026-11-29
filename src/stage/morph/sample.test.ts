import { describe, expect, it } from "vitest";
import { mulberry32 } from "../lib/random";
import { byHeight, sampleTriangles, shell } from "./sample";

// two triangles: a big one at y = 0 (area 2) and a small one at y = 5 (area 0.5)
const tris = new Float32Array([0, 0, 0, 2, 0, 0, 0, 0, 2, 0, 5, 0, 1, 5, 0, 0, 5, 1]);

describe("point sampling", () => {
  it("returns exactly n points on the surfaces, spread by area", () => {
    const pts = sampleTriangles(tris, 4000, mulberry32(1));
    expect(pts).toHaveLength(12000);
    let low = 0;
    for (let i = 0; i < 4000; i++) {
      const y = pts[i * 3 + 1]!;
      expect(y === 0 || Math.abs(y - 5) < 1e-5).toBe(true);
      if (y === 0) {
        expect(pts[i * 3]! + pts[i * 3 + 2]!).toBeLessThanOrEqual(2 + 1e-5);
        low++;
      }
    }
    expect(low / 4000).toBeCloseTo(0.8, 1);
  });

  it("is deterministic per seed and copes with empty scenes", () => {
    expect(sampleTriangles(tris, 10, mulberry32(7))).toEqual(sampleTriangles(tris, 10, mulberry32(7)));
    expect(sampleTriangles(new Float32Array(), 3, mulberry32(1))).toEqual(new Float32Array(9));
  });

  it("orders clouds bottom to top", () => {
    const sorted = byHeight(shell(500, 2, 3, mulberry32(3)));
    for (let i = 1; i < 500; i++) expect(sorted[i * 3 + 1]!).toBeGreaterThanOrEqual(sorted[(i - 1) * 3 + 1]!);
  });

  it("keeps the starfield inside its shell", () => {
    const pts = shell(300, 2, 3, mulberry32(5));
    for (let i = 0; i < 300; i++) {
      const r = Math.hypot(pts[i * 3]!, pts[i * 3 + 1]!, pts[i * 3 + 2]!);
      expect(r).toBeGreaterThanOrEqual(2 - 1e-5);
      expect(r).toBeLessThanOrEqual(3 + 1e-5);
    }
  });
});
