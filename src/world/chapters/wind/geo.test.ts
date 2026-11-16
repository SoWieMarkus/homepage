import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { BIKE_REST } from "../bike/rig";
import {
  fieldLines,
  inWater,
  landNormal,
  landPoint,
  PARK,
  power,
  RADIUS,
  rotorRpm,
  streetNetwork,
  TURBINE,
  turbinePositions,
  windSpeed,
  worldAt,
} from "./geo";

const centre = new Vector3(0, -RADIUS, 0);

describe("curved land", () => {
  it("is flat and level at the cyclist", () => {
    expect(landPoint(0, 0).length()).toBeLessThan(1e-9);
    expect(landNormal(0, 0).y).toBe(1);
    // 30 m along the street the ground drops by about a centimetre
    expect(Math.abs(landPoint(30, 0).y)).toBeLessThan(0.02);
  });

  it("curves away noticeably at the wind farm", () => {
    const p = landPoint(PARK.x, PARK.z);
    expect(p.y).toBeLessThan(-400);
    expect(p.distanceTo(centre)).toBeCloseTo(RADIUS, 3);
  });

  it("maps land onto the parked bike in world space", () => {
    expect(worldAt(0, 0).equals(BIKE_REST)).toBe(true);
  });
});

describe("street network", () => {
  const net = streetNetwork();

  it("is deterministic, sizeable and made of segment pairs", () => {
    expect(streetNetwork().major).toEqual(net.major);
    expect(net.major.length % 6).toBe(0);
    expect(net.minor.length / 6).toBeGreaterThan(400);
  });

  it("lies just above the curved ground", () => {
    const p = new Vector3();
    for (const arr of [net.major, net.minor]) {
      for (let i = 0; i < arr.length; i += 3 * 37) {
        p.set(arr[i]!, arr[i + 1]!, arr[i + 2]!);
        const h = p.distanceTo(centre) - RADIUS;
        expect(h).toBeGreaterThan(0.3);
        expect(h).toBeLessThan(1);
      }
    }
  });

  it("includes the cyclist's street through the origin", () => {
    let found = false;
    for (let i = 0; i < net.major.length; i += 3) {
      if (Math.abs(net.major[i]!) < 1 && Math.abs(net.major[i + 2]!) < 1) found = true;
    }
    expect(found).toBe(true);
  });

  it("keeps the water clear of streets", () => {
    // sample segment midpoints of local streets
    for (let i = 0; i < net.minor.length; i += 6) {
      const mx = (net.minor[i]! + net.minor[i + 3]!) / 2;
      const mz = (net.minor[i + 2]! + net.minor[i + 5]!) / 2;
      expect(inWater(mx, mz)).toBe(false);
    }
  });

  it("draws field boundaries around the wind farm", () => {
    expect(fieldLines().length).toBeGreaterThan(100);
  });
});

describe("wind farm", () => {
  it("lies well outside the city", () => {
    for (const [x, z] of turbinePositions()) expect(Math.hypot(x, z)).toBeGreaterThan(3000);
    expect(turbinePositions()).toHaveLength(9);
  });

  it("follows a sane power curve", () => {
    expect(power(2)).toBe(0);
    expect(power(12)).toBe(TURBINE.ratedMW);
    expect(power(25)).toBe(TURBINE.ratedMW);
    expect(power(8)).toBeGreaterThan(power(6));
    expect(rotorRpm(2)).toBe(0);
    expect(rotorRpm(12)).toBeGreaterThan(rotorRpm(5));
  });

  it("keeps simulated wind in a plausible range", () => {
    for (let t = 0; t < 200; t += 0.7) {
      const v = windSpeed(t, Math.floor(t) % 9);
      expect(v).toBeGreaterThan(3);
      expect(v).toBeLessThan(14);
    }
  });
});
