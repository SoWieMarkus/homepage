import { describe, expect, it } from "vitest";
import { RADIUS } from "../wind/geo";
import { Vector3 } from "three";
import { arcPoints, geoDirection, geoToLand, HAMBURG, regionLinks, REGIONS, WALLDORF } from "./earth";

const height = (p: Vector3) => p.distanceTo(new Vector3(0, -RADIUS, 0)) - RADIUS;
const peak = (a: number, b: number) => Math.max(...arcPoints(REGIONS[a]!, REGIONS[b]!).map(height));

describe("region links", () => {
  const links = regionLinks();

  it("links every region without duplicates or self-links", () => {
    const keys = links.map(([a, b]) => `${a}:${b}`);
    expect(new Set(keys).size).toBe(keys.length);
    expect(links.every(([a, b]) => a !== b)).toBe(true);
    const linked = new Set(links.flat());
    expect(linked.size).toBe(REGIONS.length);
  });

  it("connects Walldorf to every continent", () => {
    const fromWalldorf = links.filter(([a]) => a === 0).length;
    expect(fromWalldorf).toBeGreaterThanOrEqual(6);
  });

  it("bows long arcs higher than short ones", () => {
    const walldorfFrankfurt = peak(0, 1);
    const walldorfSydney = peak(
      0,
      REGIONS.findIndex((r) => r.name === "Sydney"),
    );
    expect(walldorfSydney).toBeGreaterThan(walldorfFrankfurt * 10);
  });

  it("starts and ends on the surface at the regions", () => {
    const pts = arcPoints(REGIONS[0]!, REGIONS[5]!);
    expect(height(pts[0]!)).toBeCloseTo(200, 3);
    expect(height(pts.at(-1)!)).toBeCloseTo(200, 3);
  });
});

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
    expect(perCountry(["Walldorf", "Frankfurt", "St. Leon-Rot"])).toBe(3);
    expect(perCountry(["Virginia", "California", "Illinois"])).toBe(3);
    expect(perCountry(["Tokyo", "Osaka"])).toBe(2);
  });
});
