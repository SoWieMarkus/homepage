import { mulberry32 } from "../../lib/random";
import { BIKE, RIDER } from "./bike";

/*
 * The rider as a skeleton (pure maths, metres, bike frame: forward +x, up +y,
 * right +z). Hands rest on the hoods, legs follow the cranks through a
 * two-bone IK. The head is not part of it: it lives in the gaze head, which
 * turns on its own.
 */

export type P3 = [number, number, number];

/** Bones as [from, to, radius] segments, in a fixed order the shader relies on. */
export const BONES = [
  "torso",
  "pelvis",
  "shoulders",
  "neck",
  "upperArmL",
  "upperArmR",
  "forearmL",
  "forearmR",
  "thighL",
  "thighR",
  "shinL",
  "shinR",
  "footL",
  "footR",
] as const;
export type Bone = (typeof BONES)[number];

/**
 * Body around each bone (m): radius at its start and end, and how deep it is
 * relative to its width (the torso is flatter than it is wide).
 */
export const BONE_SHAPE: Record<Bone, { from: number; to: number; depth: number }> = {
  torso: { from: 0.12, to: 0.16, depth: 0.62 },
  pelvis: { from: 0.1, to: 0.1, depth: 1 },
  shoulders: { from: 0.06, to: 0.06, depth: 1 },
  neck: { from: 0.055, to: 0.045, depth: 1 },
  upperArmL: { from: 0.05, to: 0.04, depth: 1 },
  upperArmR: { from: 0.05, to: 0.04, depth: 1 },
  forearmL: { from: 0.04, to: 0.032, depth: 1 },
  forearmR: { from: 0.04, to: 0.032, depth: 1 },
  thighL: { from: 0.082, to: 0.056, depth: 1 },
  thighR: { from: 0.082, to: 0.056, depth: 1 },
  shinL: { from: 0.054, to: 0.038, depth: 1 },
  shinR: { from: 0.054, to: 0.038, depth: 1 },
  footL: { from: 0.035, to: 0.03, depth: 1 },
  footR: { from: 0.035, to: 0.03, depth: 1 },
};

/**
 * Elbow or knee of a two-bone chain from `root` towards `target` (in the
 * x/y plane; z is interpolated). `pick` chooses between the two solutions.
 */
export function solveTwoBone(
  root: P3,
  target: P3,
  upper: number,
  lower: number,
  pick: (a: P3, b: P3) => P3,
): { joint: P3; end: P3 } {
  const dx = target[0] - root[0];
  const dy = target[1] - root[1];
  const full = Math.hypot(dx, dy);
  // out of reach (or folded): stretch towards the target as far as possible
  const d = Math.min(upper + lower - 1e-6, Math.max(Math.abs(upper - lower) + 1e-6, full));
  const ux = full > 1e-9 ? dx / full : 1;
  const uy = full > 1e-9 ? dy / full : 0;
  const along = (upper * upper + d * d - lower * lower) / (2 * d);
  const side = Math.sqrt(Math.max(0, upper * upper - along * along));
  const z = root[2] + (target[2] - root[2]) * (along / Math.max(d, 1e-9));
  const a: P3 = [root[0] + ux * along - uy * side, root[1] + uy * along + ux * side, z];
  const b: P3 = [root[0] + ux * along + uy * side, root[1] + uy * along - ux * side, z];
  const end: P3 = [root[0] + ux * d, root[1] + uy * d, target[2]];
  return { joint: pick(a, b), end };
}

/** Pedal axle of one side at crank angle θ (right side: θ, left side: θ + π). */
export function pedal(theta: number, side: 1 | -1): P3 {
  const a = side === 1 ? theta : theta + Math.PI;
  const [bx, by] = BIKE.bottomBracket;
  return [bx + Math.cos(a) * BIKE.crankLength, by + Math.sin(a) * BIKE.crankLength, side * 0.105];
}

export type Pose = Record<Bone, [P3, P3]>;

const forward = (a: P3, b: P3) => (a[0] > b[0] ? a : b);
const below = (a: P3, b: P3) => (a[1] < b[1] ? a : b);

/** The whole skeleton at crank angle θ. */
export function riderPose(theta: number): Pose {
  const [hx, hy] = RIDER.hip;
  const [sx, sy] = RIDER.shoulder;
  const [kx, ky] = RIDER.head;
  const pose = {} as Pose;
  pose.torso = [
    [hx, hy, 0],
    [sx, sy, 0],
  ];
  pose.pelvis = [
    [hx, hy - 0.02, -RIDER.hipHalfWidth],
    [hx, hy - 0.02, RIDER.hipHalfWidth],
  ];
  pose.shoulders = [
    [sx, sy, -RIDER.shoulderHalfWidth],
    [sx, sy, RIDER.shoulderHalfWidth],
  ];
  pose.neck = [
    [sx + 0.01, sy - 0.02, 0],
    [kx - 0.015, ky - 0.04, 0],
  ];

  for (const side of [-1, 1] as const) {
    const s = side === 1 ? "R" : "L";
    // arm: shoulder → elbow → hand on the hood
    const shoulder: P3 = [sx, sy, side * RIDER.shoulderHalfWidth];
    const hand: P3 = [RIDER.hand[0], RIDER.hand[1], side * RIDER.hand[2]];
    const arm = solveTwoBone(shoulder, hand, RIDER.upperArm, RIDER.forearm, below);
    pose[`upperArm${s}`] = [shoulder, arm.joint];
    pose[`forearm${s}`] = [arm.joint, arm.end];

    // leg: hip → knee (always forward) → ankle on the pedal
    const p = pedal(theta, side);
    const hip: P3 = [hx, hy - 0.04, side * RIDER.hipHalfWidth];
    const ankle: P3 = [p[0] + RIDER.ankle[0], p[1] + RIDER.ankle[1], p[2]];
    const leg = solveTwoBone(hip, ankle, RIDER.thigh, RIDER.shin, forward);
    pose[`thigh${s}`] = [hip, leg.joint];
    pose[`shin${s}`] = [leg.joint, leg.end];
    pose[`foot${s}`] = [leg.end, [leg.end[0] + RIDER.foot, leg.end[1] - 0.05, leg.end[2]]];
  }
  return pose;
}

/** Write a pose into flat arrays (from / to, xyz per bone) for the shader. */
export function packPose(pose: Pose, from: Float32Array, to: Float32Array): void {
  BONES.forEach((bone, i) => {
    from.set(pose[bone][0], i * 3);
    to.set(pose[bone][1], i * 3);
  });
}

export interface RiderCloud {
  /** bone index per point */
  bone: Float32Array;
  /** 0..1 along the bone */
  along: Float32Array;
  /** angle around the bone (radians) */
  angle: Float32Array;
  /** 0.85..1: a little depth, like a real scan */
  radial: Float32Array;
}

/** Points on the surface of every bone, more on bigger bones. */
export function riderCloud(density = 7500, seed = 1607): RiderCloud {
  const rand = mulberry32(seed);
  const rest = riderPose(0);
  const counts = BONES.map((bone) => {
    const [a, b] = rest[bone];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const r = (BONE_SHAPE[bone].from + BONE_SHAPE[bone].to) / 2;
    return Math.max(24, Math.round(density * Math.PI * r * (length + r)));
  });
  const total = counts.reduce((a, n) => a + n, 0);
  const cloud: RiderCloud = {
    bone: new Float32Array(total),
    along: new Float32Array(total),
    angle: new Float32Array(total),
    radial: new Float32Array(total),
  };
  let k = 0;
  counts.forEach((n, i) => {
    for (let j = 0; j < n; j++, k++) {
      cloud.bone[k] = i;
      // a little past both ends, so neighbouring bones overlap at the joints
      cloud.along[k] = -0.08 + rand() * 1.16;
      cloud.angle[k] = rand() * Math.PI * 2;
      cloud.radial[k] = 0.85 + rand() * 0.15;
    }
  });
  return cloud;
}
