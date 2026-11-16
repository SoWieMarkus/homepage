import { smoothstep } from "../story/progress";

export type Vec3 = readonly [number, number, number];

export interface CameraKey {
  /** Story progress at which the camera is exactly here. */
  at: number;
  position: Vec3;
  target: Vec3;
  fov: number;
}

export interface CameraPose {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: Vec3, b: Vec3, t: number): [number, number, number] => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];

/**
 * Camera pose at progress `p`. Keys must be sorted by `at`.
 * Segments are eased so the camera settles on every key.
 * With `snap`, the camera jumps to the nearest key instead (reduced motion).
 */
export function sampleRail(keys: readonly CameraKey[], p: number, snap = false): CameraPose {
  const first = keys[0];
  const last = keys.at(-1);
  if (!first || !last) throw new Error("camera rail needs at least one key");

  let from = first;
  let to = first;
  if (p >= last.at) {
    from = to = last;
  } else if (p > first.at) {
    const next = keys.findIndex((k) => k.at > p);
    from = keys[next - 1] ?? first;
    to = keys[next] ?? last;
  }

  const span = to.at - from.at;
  let t = span > 0 ? smoothstep(0, 1, (p - from.at) / span) : 0;
  if (snap) t = t < 0.5 ? 0 : 1;

  return {
    position: lerp3(from.position, to.position, t),
    target: lerp3(from.target, to.target, t),
    fov: lerp(from.fov, to.fov, t),
  };
}

/**
 * Camera path through the story. Chapters 1–2 are choreographed; chapters
 * 3–4 still frame their placeholders.
 *   android  ~1 unit  · thesis ~4 units · twins ~40 units · cloud ~120 units
 */
export const rail: CameraKey[] = [
  // android: start inside the display, pull back until the apps are readable
  // (camera sits left of the phone so the display clears the hero text)
  { at: 0, position: [-0.17, 0.235, 0.62], target: [-0.17, 0.235, 0], fov: 40 },
  { at: 0.42, position: [0, 0.02, 2.05], target: [0, -0.02, 0], fov: 40 },
  { at: 0.75, position: [0.42, 0.12, 2.1], target: [0, -0.02, 0], fov: 40 },
  // thesis: the phone spins, then the cyclist rides towards us and stops
  // with the handlebar right under it
  { at: 0.9, position: [1.6, 1.0, 5.5], target: [-0.3, 0, 0], fov: 40 },
  { at: 1.0, position: [10, 3, 4.6], target: [-1.2, 0.9, 0], fov: 45 },
  { at: 1.08, position: [9.4, 3.3, 4.2], target: [-1.2, 1.0, 0], fov: 45 },
  // rider's point of view: handlebar, phone, road ahead
  { at: 1.18, position: [-1.13, 3.77, 0], target: [3.2, -1.9, 0.3], fov: 58 },
  { at: 1.34, position: [-1.13, 3.77, 0.02], target: [3.6, -1.5, 0.7], fov: 58 },
  // pull back to see the whole cyclist
  { at: 1.52, position: [2.5, 1.5, 27], target: [-2.6, -1.4, 0], fov: 40 },
  { at: 1.68, position: [10, 3, 24], target: [-2.6, -1.2, 0], fov: 40 },
  // the twin lab: face and phone at (0, 0, 0)
  { at: 1.84, position: [5.4, 4.0, 10.2], target: [-0.9, 2.1, 0], fov: 40 },
  { at: 2, position: [6.0, 4.6, 11], target: [-0.9, 2.1, 0], fov: 40 },
  { at: 2.15, position: [30, 22, 60], target: [0, 6, 0], fov: 45 },
  { at: 2.8, position: [-40, 30, 55], target: [0, 8, 0], fov: 45 },
  { at: 3.15, position: [0, 60, 260], target: [0, 0, 0], fov: 40 },
  { at: 4, position: [90, 70, 220], target: [0, 0, 0], fov: 40 },
];
