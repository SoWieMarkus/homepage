import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { BIKE_REST } from "../bike/rig";
import {
  CENTRE,
  CITY_REACH,
  landNormal,
  landPoint,
  PARK,
  power,
  RADIUS,
  revealRadius,
  ROUTE,
  rotorRpm,
  streetCloud,
  T,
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

describe("street cloud", () => {
  const net = streetCloud();

  const major = net.major.position;
  const minor = net.minor.position;

  it("is deterministic, sizeable and made of (x, z, random) triples", () => {
    expect(streetCloud().major.position).toEqual(major);
    expect(major.length % 3).toBe(0);
    expect(minor.length / 3).toBeGreaterThan(5000);
    for (let i = 2; i < minor.length; i += 3 * 41) {
      expect(minor[i]).toBeGreaterThanOrEqual(0);
      expect(minor[i]).toBeLessThan(1);
    }
  });

  it("includes the cyclist's street through the origin", () => {
    let found = false;
    for (let i = 0; i < major.length; i += 3) {
      if (Math.abs(major[i]!) < 5 && Math.abs(major[i + 1]!) < 5) found = true;
    }
    expect(found).toBe(true);
  });

  it("routes the cyclist through the network: from under the bike along the ring, out east", () => {
    const { position, route } = net.major;
    let start = Infinity;
    let end = -Infinity;
    let endX = 0;
    let onRoute = 0;
    for (let i = 0; i < route.length; i++) {
      const d = route[i]!;
      if (d < 0) continue;
      onRoute++;
      expect(d).toBeLessThanOrEqual(ROUTE.length + 1e-6);
      if (d < start) start = d;
      if (d > end) {
        end = d;
        endX = position[i * 3]!;
      }
      // the first metres run right under the bike, along +x
      if (d < 20) {
        expect(Math.abs(position[i * 3]! - d)).toBeLessThan(8);
        expect(Math.abs(position[i * 3 + 1]!)).toBeLessThan(6);
      }
    }
    expect(onRoute).toBeGreaterThan(500);
    expect(start).toBeLessThan(10);
    expect(ROUTE.length).toBeGreaterThan(2000);
    // it leaves the city towards the wind farm
    expect(endX).toBeGreaterThan(1800);
    expect(net.minor.route.every((r) => r === -1)).toBe(true);
  });

  it("keeps the city together: no road out to the wind farm", () => {
    for (const arr of [major, minor]) {
      for (let i = 0; i < arr.length; i += 3) {
        expect(Math.hypot(arr[i]! - CENTRE.x, arr[i + 1]! - CENTRE.z)).toBeLessThan(3000);
      }
    }
  });

  it("measures distance along each street for the light pulses", () => {
    for (const set of [net.major, net.minor]) expect(set.along.length).toBe(set.position.length / 3);
    // consecutive points of a ring road are a few metres apart along it
    const a = net.major.along;
    let close = 0;
    for (let i = 1; i < 400; i++) if (Math.abs(Math.abs(a[i]!) - Math.abs(a[i - 1]!)) < 12) close++;
    expect(close).toBeGreaterThan(300);
    // traffic runs both ways
    expect([...a].some((v) => v < 0)).toBe(true);
    expect([...a].some((v) => v > 0)).toBe(true);
  });
});

describe("city reveal", () => {
  it("shows nothing during the ride and the whole map once the camera has climbed", () => {
    expect(revealRadius(1.5)).toBe(0);
    expect(revealRadius(T.cityReveal[0])).toBe(0);
    expect(revealRadius(2.16)).toBeGreaterThan(200);
    expect(revealRadius(2.16)).toBeLessThan(1500);
    expect(revealRadius(T.cityReveal[1])).toBe(CITY_REACH);
    expect(CITY_REACH).toBeGreaterThan(Math.hypot(PARK.x, PARK.z));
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
