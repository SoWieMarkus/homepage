import { describe, expect, it } from "vitest";
import { BIKE_REST } from "../bike/rig";
import {
  ALSTER,
  cityLayout,
  cityState,
  ELBE,
  landToWorld,
  PARK,
  power,
  rotorRpm,
  TURBINE,
  turbinePositions,
  windSpeed,
} from "./geo";

describe("city", () => {
  const city = cityLayout();

  it("is deterministic and reasonably sized", () => {
    expect(cityLayout()).toEqual(city);
    expect(city.length).toBeGreaterThan(300);
    expect(city.length).toBeLessThan(1500);
  });

  it("keeps the cyclist's street free", () => {
    const blocking = city.filter((b) => Math.abs(b.z) - b.d / 2 < 9);
    expect(blocking).toEqual([]);
  });

  it("leaves the Alster and the Elbe open", () => {
    const wet = city.filter(
      (b) =>
        (b.x > ALSTER.x0 && b.x < ALSTER.x1 && b.z > ALSTER.z0 && b.z < ALSTER.z1) ||
        (b.z > ELBE.z0 && b.z < ELBE.z1),
    );
    expect(wet).toEqual([]);
  });

  it("maps the street origin onto the parked bike", () => {
    expect(landToWorld(0, 0, 0).equals(BIKE_REST)).toBe(true);
  });

  it("turns into a blueprint: solid gone, wire back after lift-off", () => {
    expect(cityState(1.2).solid).toBe(0);
    expect(cityState(2.3).solid).toBe(1);
    expect(cityState(1.85).wireOpacity).toBeLessThan(0.2);
    expect(cityState(2.3).wireOpacity).toBeGreaterThan(0.5);
  });
});

describe("wind farm", () => {
  it("lies well outside the city", () => {
    for (const [x, z] of turbinePositions()) expect(Math.hypot(x, z)).toBeGreaterThan(3000);
    expect(turbinePositions()).toHaveLength(9);
    expect(Math.hypot(PARK.x, PARK.z)).toBeGreaterThan(5000);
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
