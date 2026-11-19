import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { isVisible } from "../../scan/scanMaterial";
import { terrainHeight } from "../wind/countryside";
import { landPoint, TURBINE, turbinePositions } from "../wind/geo";
import { turbineState } from "../wind/morph";
import { FLOW, flowPoints, spineAt } from "./bundle";
import { HALL_LAND, hallPoint } from "./earth";
import { HALL } from "./hall";
import { T } from "./timing";

const data = flowPoints(3000);
const count = data.source.length / 3;
const at = (arr: Float32Array, i: number) => new Vector3().fromArray(arr, i * 3);

describe("wind farm → data hall", () => {
  it("dissolves the turbines into points before the flow is under way", () => {
    expect(isVisible(turbineState(T.dissolve[0] - 0.01))).toBe(true);
    expect(isVisible(turbineState(T.dissolve[1]))).toBe(false);
  });

  it("starts every point on a turbine and lands it in the hall", () => {
    const sites = turbinePositions().map(([x, z]) => landPoint(x, z, terrainHeight(x, z)));
    const hall = hallPoint(0, 0, 0);
    for (let i = 0; i < count; i += 11) {
      const from = at(data.source, i);
      expect(Math.min(...sites.map((s) => s.distanceTo(from)))).toBeLessThan(
        TURBINE.hub + TURBINE.rotor + 10,
      );
      expect(at(data.dest, i).distanceTo(hall)).toBeLessThan(Math.hypot(HALL.width, HALL.depth) / 2);
    }
  });

  it("lets the turbine nearest the hall go first", () => {
    const departures = new Map<string, number[]>();
    for (let i = 0; i < count; i++) {
      const s = at(data.source, i);
      const key = turbinePositions()
        .map(([x, z]) => Math.hypot(s.x - x, s.z - z))
        .indexOf(Math.min(...turbinePositions().map(([x, z]) => Math.hypot(s.x - x, s.z - z))));
      const list = departures.get(String(key)) ?? [];
      list.push(data.shape[i * 3]!);
      departures.set(String(key), list);
    }
    const mean = (k: number) => {
      const l = departures.get(String(k))!;
      return l.reduce((a, b) => a + b, 0) / l.length;
    };
    const byDistance = turbinePositions()
      .map(([x, z], k) => ({ k, d: Math.hypot(HALL_LAND.x - x, HALL_LAND.z - z) }))
      .toSorted((a, b) => a.d - b.d);
    expect(mean(byDistance[0]!.k)).toBeLessThan(mean(byDistance.at(-1)!.k));
    for (let i = 0; i < count; i++) expect(data.shape[i * 3]).toBeLessThanOrEqual(FLOW.lead);
  });

  it("carries the bundle high over the land, between the farm and the hall", () => {
    for (let u = 0; u <= 1; u += 0.1) expect(spineAt(u).h).toBeGreaterThan(200);
    const start = spineAt(0);
    const end = spineAt(1);
    expect(Math.hypot(end.x - HALL_LAND.x, end.z - HALL_LAND.z)).toBeLessThan(600);
    expect(Math.hypot(start.x - end.x, start.z - end.z)).toBeGreaterThan(5000);
  });
});
