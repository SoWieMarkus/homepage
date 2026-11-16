import { describe, expect, it } from "vitest";
import { RADIUS } from "../wind/geo";
import { geoDirection, geoToLand, HAMBURG, REGIONS, WALLDORF } from "./earth";

const perCountry = (names: string[]) => REGIONS.filter((r) => names.includes(r.name)).length;

describe("globe frame", () => {
  it("puts Hamburg on top of the land sphere", () => {
    const up = geoDirection(HAMBURG.lat, HAMBURG.lon);
    expect(up.y).toBeCloseTo(1, 9);
    const [x, z] = geoToLand(HAMBURG.lat, HAMBURG.lon);
    expect(Math.hypot(x, z)).toBeLessThan(1e-6);
  });

  it("keeps north at −z and east at +x", () => {
    const north = geoDirection(HAMBURG.lat + 5, HAMBURG.lon);
    const east = geoDirection(HAMBURG.lat, HAMBURG.lon + 5);
    expect(north.z).toBeLessThan(0);
    expect(Math.abs(north.x)).toBeLessThan(0.01);
    expect(east.x).toBeGreaterThan(0);
  });

  it("places Walldorf south-southwest of Hamburg, scaled to the sphere", () => {
    const [x, z] = geoToLand(WALLDORF.lat, WALLDORF.lon);
    expect(z).toBeGreaterThan(0); // south
    expect(x).toBeLessThan(0); // a little west
    // ~480 km on Earth ≈ 4.3° of arc
    const d = Math.hypot(x, z);
    expect(d / RADIUS).toBeGreaterThan(0.07);
    expect(d / RADIUS).toBeLessThan(0.08);
  });

  it("lists the 16 approximate regions with 2–3 AZs each", () => {
    expect(REGIONS).toHaveLength(16);
    expect(REGIONS.every((r) => r.azs >= 2 && r.azs <= 3)).toBe(true);
    expect(perCountry(["Walldorf", "Frankfurt", "Berlin"])).toBe(3);
    expect(perCountry(["Virginia", "California", "Illinois"])).toBe(3);
    expect(perCountry(["Tokyo", "Osaka"])).toBe(2);
  });
});
