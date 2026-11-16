import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { RADIUS } from "../wind/geo";
import { CABLE, CABLE_LENGTH, cablePose, SHAFT } from "./fibre";
import { hallPoint } from "./earth";
import { HATCH } from "./hall";
import { T } from "./timing";

const centre = new Vector3(0, -RADIUS, 0);
/** Height above the land sphere (m) of a land-space point. */
const height = (v: Vector3) => v.distanceTo(centre) - RADIUS;

describe("fibre cable", () => {
  it("opens above ground at the wind farm and ends just above the hall floor at the hatch", () => {
    const start = CABLE.getPointAt(0);
    expect(height(start)).toBeGreaterThan(0);
    expect(Math.hypot(start.x - SHAFT.x, start.z - SHAFT.z)).toBeLessThan(50);
    const end = CABLE.getPointAt(1);
    expect(end.distanceTo(hallPoint(HATCH.x, 1.2, HATCH.z))).toBeLessThan(1e-6);
  });

  it("runs underground in between, kilometres long", () => {
    for (let u = 0.1; u < 0.9; u += 0.05) expect(height(CABLE.getPointAt(u))).toBeLessThan(-10);
    expect(CABLE_LENGTH).toBeGreaterThan(6000);
  });

  it("carries the camera from the shaft to the hatch, always looking ahead", () => {
    const first = cablePose(T.cable[0]);
    const last = cablePose(T.cable[1]);
    expect(first.position).not.toEqual(last.position);
    const mid = cablePose((T.cable[0] + T.cable[1]) / 2);
    const forward = new Vector3(...mid.target).sub(new Vector3(...mid.position));
    expect(forward.length()).toBeGreaterThan(1);
  });
});
