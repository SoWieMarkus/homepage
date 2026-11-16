import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { rail, sampleRail } from "../../cameraRail";
import {
  geoDirection,
  germanyPresence,
  GLOBE_CENTRE,
  globePresence,
  NORTH_AXIS,
  spinPresence,
  T,
} from "./earth";
import { GERMANY } from "./germany";

const GERMANY_CENTRE = geoDirection(51.0, 10.3);

/** Angle (degrees) between the camera's view from the globe centre and Germany. */
function offGermany(p: number): number {
  const pose = sampleRail(rail, p);
  const fromCentre = new Vector3(...pose.position).sub(GLOBE_CENTRE).normalize();
  return (fromCentre.angleTo(GERMANY_CENTRE) * 180) / Math.PI;
}

describe("rising out of the hall to the globe", () => {
  it("knows Germany's outline", () => {
    const mainland = GERMANY.reduce((a, r) => (r.length > a.length ? r : a), GERMANY[0]!);
    expect(mainland.length).toBeGreaterThan(200);
    for (const [lon, lat] of mainland) {
      expect(lon).toBeGreaterThan(5.5);
      expect(lon).toBeLessThan(15.5);
      expect(lat).toBeGreaterThan(47);
      expect(lat).toBeLessThan(55.2);
    }
  });

  it("shows Germany and its regions before the rest of the world", () => {
    expect(germanyPresence(T.germany[1])).toBe(1);
    expect(globePresence(T.germany[1])).toBe(0);
    expect(T.globe[0]).toBeGreaterThan(T.germany[1]);
  });

  it("stays over Germany first and keeps Europe in front when pulling out", () => {
    expect(offGermany(3.7)).toBeLessThan(6);
    expect(offGermany(3.75)).toBeLessThan(6);
    expect(offGermany(3.86)).toBeLessThan(20);
    expect(offGermany(4)).toBeLessThan(28);
  });

  it("turns the globe only at the very end, around the Earth's axis", () => {
    expect(spinPresence(3.85)).toBe(0);
    expect(spinPresence(4)).toBe(1);
    // the axis points north: Hamburg (at the top of the land sphere) lies in the northern half
    expect(NORTH_AXIS.y).toBeGreaterThan(0.7);
    expect(NORTH_AXIS.length()).toBeCloseTo(1, 9);
  });
});
