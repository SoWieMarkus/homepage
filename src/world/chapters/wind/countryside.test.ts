import { describe, expect, it } from "vitest";
import { CENTRE, turbinePositions } from "./geo";
import { fieldLayout, TERRAIN, terrainHeight, treeSpots } from "./countryside";

describe("countryside around the wind farm", () => {
  it("rolls gently inside the patch and is flat at its edges and in the city", () => {
    let max = 0;
    for (let x = TERRAIN.x0; x <= TERRAIN.x1; x += 97) {
      for (let z = TERRAIN.z0; z <= TERRAIN.z1; z += 89) {
        const h = terrainHeight(x, z);
        expect(h).toBeGreaterThanOrEqual(0);
        max = Math.max(max, h);
      }
    }
    expect(max).toBeGreaterThan(15);
    expect(max).toBeLessThanOrEqual(TERRAIN.amplitude);
    expect(terrainHeight(TERRAIN.x0, (TERRAIN.z0 + TERRAIN.z1) / 2)).toBe(0);
    expect(terrainHeight(CENTRE.x, CENTRE.z)).toBe(0);
    expect(terrainHeight(0, 0)).toBe(0);
  });

  it("is deterministic", () => {
    expect(terrainHeight(6000, -2000)).toBe(terrainHeight(6000, -2000));
    expect(fieldLayout()).toEqual(fieldLayout());
  });

  it("lays out a patchwork of crops, meadows and some woods", () => {
    const fields = fieldLayout();
    expect(fields.length).toBeGreaterThan(150);
    const kinds = new Set(fields.map((f) => f.kind));
    expect(kinds).toEqual(new Set(["crop", "meadow", "wood"]));
    expect(fields.filter((f) => f.kind === "wood").length).toBeLessThan(fields.length * 0.2);
  });

  it("plants trees in the woods and along hedges, never on a turbine", () => {
    const turbines = turbinePositions();
    const trees = treeSpots(fieldLayout(), turbines);
    expect(trees.length / 3).toBeGreaterThan(1000);
    for (let i = 0; i < trees.length; i += 3) {
      for (const [x, z] of turbines) expect(Math.hypot(trees[i]! - x, trees[i + 1]! - z)).toBeGreaterThan(45);
    }
  });
});
