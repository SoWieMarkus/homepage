import { describe, expect, it } from "vitest";
import { BONES, pedal, type P3, riderCloud, riderPose, solveTwoBone } from "./skeleton";
import { RIDER } from "./bike";

const dist = (a: P3, b: P3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

describe("rider skeleton", () => {
  it("keeps bone lengths through a whole crank turn", () => {
    for (let theta = 0; theta < Math.PI * 2; theta += 0.2) {
      const pose = riderPose(theta);
      for (const s of ["L", "R"] as const) {
        expect(dist(...pose[`thigh${s}`])).toBeCloseTo(RIDER.thigh, 4);
        expect(dist(...pose[`shin${s}`])).toBeCloseTo(RIDER.shin, 4);
        expect(dist(...pose[`upperArm${s}`])).toBeCloseTo(RIDER.upperArm, 4);
      }
    }
  });

  it("keeps the feet on the pedals, knees in front of the hips", () => {
    for (let theta = 0; theta < Math.PI * 2; theta += 0.2) {
      const pose = riderPose(theta);
      for (const [s, side] of [
        ["L", -1],
        ["R", 1],
      ] as const) {
        const p = pedal(theta, side);
        const ankle = pose[`shin${s}`][1];
        expect(Math.hypot(ankle[0] - p[0] - RIDER.ankle[0], ankle[1] - p[1] - RIDER.ankle[1])).toBeLessThan(
          1e-6,
        );
        expect(pose[`thigh${s}`][1][0]).toBeGreaterThan(pose[`thigh${s}`][0][0]);
      }
    }
  });

  it("puts the pedals opposite each other", () => {
    const r = pedal(0.7, 1);
    const l = pedal(0.7, -1);
    expect(r[0] + l[0]).toBeCloseTo(2 * -0.02, 9);
  });

  it("stretches towards a target out of reach without breaking the bones", () => {
    const { joint, end } = solveTwoBone([0, 0, 0], [5, 0, 0], 1, 1, (a) => a);
    expect(dist([0, 0, 0], joint)).toBeCloseTo(1, 5);
    expect(dist(joint, end)).toBeCloseTo(1, 5);
  });
});

describe("rider point cloud", () => {
  it("covers every bone, bigger bones with more points", () => {
    const cloud = riderCloud();
    const perBone = BONES.map((_, i) => cloud.bone.filter((b) => b === i).length);
    expect(perBone.every((n) => n > 0)).toBe(true);
    expect(perBone[BONES.indexOf("torso")]).toBeGreaterThan(perBone[BONES.indexOf("forearmL")]!);
    expect(cloud.bone.length).toBeGreaterThan(2000);
    expect(cloud.bone.length).toBeLessThan(20_000);
  });
});
