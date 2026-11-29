import { describe, expect, it } from "vitest";
import { mulberry32 } from "../../lib/random";
import { hill, ISLAND_RADIUS, PV, pvTables, treeSpots } from "./land";

describe("island", () => {
  it("puts the turbine on a hill that rounds off at the rim", () => {
    expect(hill(0, 0)).toBeGreaterThan(hill(80, 0));
    expect(hill(ISLAND_RADIUS, 0)).toBeLessThan(hill(0, 0) - 10);
  });

  it("lays out the PV field and keeps trees out of it", () => {
    expect(pvTables()).toHaveLength(PV.rows * PV.tables);
    const trees = treeSpots(mulberry32(3));
    expect(trees).toHaveLength(46);
    for (const [x, z] of trees) {
      const inField = x > PV.rowX - 12 && x < PV.rowX + PV.rows * PV.rowGap + 8 && Math.abs(z) < 40;
      expect(inField).toBe(false);
    }
  });
});
