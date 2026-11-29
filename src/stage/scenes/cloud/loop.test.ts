import { describe, expect, it } from "vitest";
import {
  cloudAt,
  column,
  filterPlane,
  flight,
  FILTERS,
  HALL_X,
  hostPosition,
  LOOP,
  rejection,
  roundOf,
  spin,
  VMS,
  zoom,
} from "./loop";

const times = Array.from({ length: LOOP * 4 }, (_, i) => i / 4);

describe("cortex loop", () => {
  it("places every round's VM on a host that passed all filters", () => {
    for (let i = 0; i < VMS.length; i++) {
      const round = roundOf(i);
      expect(round.decision.chosen).not.toBeNull();
      expect(round.decision.rejected.has(round.decision.chosen!)).toBe(false);
    }
    expect(roundOf(0).decision.chosen).not.toBe(roundOf(1).decision.chosen);
  });

  it("sweeps the filter planes through the whole hall, one after another", () => {
    const planes = times.map(filterPlane).filter((p) => p !== null);
    expect(new Set(planes.map((p) => p.index)).size).toBe(FILTERS.length);
    expect(Math.min(...planes.map((p) => p.x))).toBeLessThan(-HALL_X);
    expect(Math.max(...planes.map((p) => p.x))).toBeGreaterThan(HALL_X - 1.2);
  });

  it("filters out rejected hosts only, before weighing, and resets far out", () => {
    const round = roundOf(0);
    for (const host of round.hosts) {
      const rejected = round.decision.rejected.has(host.id);
      expect(rejection(round, host, 7)).toBeCloseTo(rejected ? 1 : 0, 5);
      expect(rejection(round, host, 2)).toBe(0);
      expect(rejection(round, host, 14.5)).toBe(0);
      if (rejected) expect(column(round, host, 9)).toBe(0);
    }
    const winner = round.hosts.find((h) => h.id === round.decision.chosen)!;
    expect(column(round, winner, 9)).toBeGreaterThan(0);
  });

  it("lands the VM before rising, rises to the globe and comes back", () => {
    expect(flight(12)).toBe(1);
    expect(zoom(12)).toBe(0);
    expect(zoom(16)).toBeGreaterThan(0);
    expect(zoom(16)).toBeLessThan(1);
    expect(zoom(19)).toBe(1);
    expect(zoom(24)).toBe(1);
    expect(zoom(31.5)).toBe(0);
    expect(spin(27.5)).toBeCloseTo(Math.PI * 2);
  });

  it("lays the racks out symmetrically around the hall centre", () => {
    const xs = roundOf(0).hosts.map((h) => hostPosition(h)[0]);
    expect(Math.min(...xs)).toBeCloseTo(-Math.max(...xs));
  });

  it("holds still with reduced motion", () => {
    expect(cloudAt(3, true)).toEqual(cloudAt(77, true));
    expect(cloudAt(3, true).zoom).toBe(0);
  });
});
