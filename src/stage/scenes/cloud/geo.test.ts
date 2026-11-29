import { describe, expect, it } from "vitest";
import {
  arc,
  EARTH_RADIUS,
  fibonacciSphere,
  geoDirection,
  NORTH_AXIS,
  REGIONS,
  toLatLon,
  WALLDORF,
} from "./geo";

describe("globe", () => {
  it("puts Walldorf on top, north towards −z and east towards +x", () => {
    const w = geoDirection(WALLDORF.lat, WALLDORF.lon);
    expect(w.y).toBeCloseTo(1, 6);
    const north = geoDirection(WALLDORF.lat + 1, WALLDORF.lon);
    const east = geoDirection(WALLDORF.lat, WALLDORF.lon + 1);
    expect(north.z).toBeLessThan(0);
    expect(east.x).toBeGreaterThan(0);
    expect(NORTH_AXIS.length()).toBeCloseTo(1, 6);
  });

  it("converts back and forth", () => {
    for (const r of REGIONS) {
      const back = toLatLon(geoDirection(r.lat, r.lon));
      expect(back.lat).toBeCloseTo(r.lat, 6);
      expect(back.lon).toBeCloseTo(r.lon, 6);
    }
  });

  it("spreads points evenly on the unit sphere", () => {
    const pts = fibonacciSphere(1000);
    let up = 0;
    for (let i = 0; i < 1000; i++) {
      expect(Math.hypot(pts[i * 3]!, pts[i * 3 + 1]!, pts[i * 3 + 2]!)).toBeCloseTo(1, 5);
      if (pts[i * 3 + 1]! > 0) up++;
    }
    expect(up).toBe(500);
  });

  it("arcs from region to region above the surface", () => {
    const tokyo = REGIONS.find((r) => r.name === "Tokyo")!;
    const points = arc(WALLDORF, tokyo);
    expect(points[0]!.length()).toBeCloseTo(EARTH_RADIUS, 4);
    expect(points.at(-1)!.length()).toBeCloseTo(EARTH_RADIUS, 4);
    expect(points[24]!.length()).toBeGreaterThan(EARTH_RADIUS * 1.05);
  });
});
