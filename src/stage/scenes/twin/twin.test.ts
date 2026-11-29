import { describe, expect, it } from "vitest";
import { irradiance, LOOP, rotorRpm, sparkline, trackerTilt, turbinePower, twinAt } from "./twin";
import { TURBINE } from "./turbine";

const times = Array.from({ length: LOOP * 4 }, (_, i) => i / 4);

describe("twin model", () => {
  it("follows a power curve: cut-in, cubic, rated, cut-out", () => {
    expect(turbinePower(2)).toBe(0);
    expect(turbinePower(7)).toBeGreaterThan(0);
    expect(turbinePower(7)).toBeLessThan(turbinePower(10));
    expect(turbinePower(14)).toBe(TURBINE.ratedMW);
    expect(turbinePower(30)).toBe(0);
    expect(rotorRpm(2)).toBe(0);
  });

  it("keeps the sun up all day, brightest around noon", () => {
    for (const t of times) expect(twinAt(t).sun[1]).toBeGreaterThan(0);
    expect(irradiance(LOOP / 2)).toBeGreaterThan(800);
    expect(irradiance(0.2)).toBeLessThan(irradiance(LOOP / 2) / 4);
  });

  it("turns the trackers from east to west", () => {
    expect(trackerTilt(1)).toBeGreaterThan(0);
    expect(trackerTilt(LOOP - 1)).toBeLessThan(0);
    expect(Math.abs(trackerTilt(LOOP / 2))).toBeLessThan(0.05);
  });

  it("scans first, then gusts mid-morning", () => {
    expect(twinAt(2).scan).not.toBeNull();
    expect(twinAt(6).scan).toBeNull();
    expect(twinAt(7.5).wind).toBeGreaterThan(twinAt(4).wind + 3);
    expect(twinAt(7.5).rpm).toBeGreaterThan(twinAt(4).rpm);
  });

  it("loops and holds still with reduced motion", () => {
    expect(twinAt(3)).toEqual(twinAt(3 + LOOP));
    expect(twinAt(1, true)).toEqual(twinAt(50, true));
  });

  it("draws the day's PV output so far", () => {
    expect(sparkline(0)).toEqual([]);
    for (const level of sparkline(LOOP)) expect(level).toBeGreaterThanOrEqual(0);
    expect(sparkline(LOOP)).toHaveLength(10);
    expect(sparkline(LOOP / 2).length).toBeLessThan(sparkline(LOOP).length);
  });
});
