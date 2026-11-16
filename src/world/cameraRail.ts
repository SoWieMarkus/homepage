import { smoothstep } from "../story/progress";
import { Vector3 } from "three";
import { M } from "./chapters/bike/rig";
import { aboveHall, GLOBE_CENTRE, hallWorld } from "./chapters/cloud/earth";
import { PARK, RADIUS, worldAt } from "./chapters/wind/geo";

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
 * Portrait screens see far less sideways at the same vertical FOV. Widen it
 * (up to a limit) so a phone frames roughly what a square screen would.
 */
export function portraitFov(fov: number, aspect: number): number {
  const widen = Math.min(1.9, Math.max(1, 0.85 / aspect));
  if (widen === 1) return fov;
  return (Math.atan(Math.tan((fov * Math.PI) / 360) * widen) * 360) / Math.PI;
}

/**
 * World-space key from land coordinates: (x, z) in metres from the
 * cyclist's street along the curved ground, h metres above it.
 */
function land(x: number, h: number, z: number): Vec3 {
  const v = worldAt(x, z, h);
  return [v.x, v.y, v.z];
}

/** Same, relative to the wind farm centre. */
const park = (x: number, h: number, z: number) => land(PARK.x + x, h, PARK.z + z);

const vec = (v: Vector3): Vec3 => [v.x, v.y, v.z];
const CENTRE = vec(GLOBE_CENTRE);
const HALL = vec(hallWorld(0, 0, 0));

/** Camera in orbit: direction from the globe centre, distance in globe radii. */
function orbit(dir: Vec3, radii: number): Vec3 {
  const d = new Vector3(...dir).normalize().multiplyScalar(radii * RADIUS * M);
  return vec(d.add(GLOBE_CENTRE));
}

/**
 * Camera path through the story. Chapters 1–3 are choreographed; chapter 4
 * still frames its placeholder.
 *   android ~1 unit · thesis ~10 units · twins ~10⁴ units (1 m = 7 units)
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
  // (target below the phone so it sits above the centre of the screen)
  { at: 1.0, position: [11.5, 2.2, 5.2], target: [-1.2, -0.4, 0], fov: 45 },
  { at: 1.08, position: [10.8, 2.4, 4.8], target: [-1.2, -0.3, 0], fov: 45 },
  // rider's point of view: handlebar, phone, road ahead
  { at: 1.18, position: [-1.13, 3.77, 0], target: [3.2, -1.9, 0.3], fov: 58 },
  { at: 1.34, position: [-1.13, 3.77, 0.02], target: [3.6, -1.5, 0.7], fov: 58 },
  // pull back to see the whole cyclist
  { at: 1.52, position: [2.5, 1.5, 27], target: [-2.6, -1.4, 0], fov: 40 },
  { at: 1.68, position: [10, 3, 24], target: [-2.6, -1.2, 0], fov: 40 },
  // the twin lab: face and phone at (0, 0, 0)
  { at: 1.84, position: [5.4, 4.0, 10.2], target: [-0.9, 2.1, 0], fov: 40 },
  { at: 2, position: [6.0, 4.6, 11], target: [-0.9, 2.1, 0], fov: 40 },
  // digital twins: lift off above the street, Hamburg shrinks below…
  { at: 2.16, position: land(20, 170, 160), target: land(0, 0, -20), fov: 45 },
  { at: 2.32, position: land(150, 1300, 1100), target: land(100, 0, -200), fov: 45 },
  // …then follow the curve of the land towards the countryside: the horizon
  // bends, the wind farm comes up over it
  { at: 2.42, position: land(1700, 1900, 600), target: land(5200, 0, -1600), fov: 45 },
  { at: 2.52, position: land(3900, 1300, -300), target: land(6000, 0, -1900), fov: 45 },
  { at: 2.62, position: park(-1150, 380, 1050), target: park(0, 70, 0), fov: 45 },
  { at: 2.85, position: park(-550, 300, 1250), target: park(100, 80, 0), fov: 45 },
  { at: 3, position: park(150, 420, 1350), target: park(100, 80, 0), fov: 45 },
  // cloud: from the wind farm across the land to the data hall at Walldorf…
  { at: 3.08, position: land(2800, 2600, -200), target: HALL, fov: 45 },
  { at: 3.15, position: vec(aboveHall(-900, 1600, 1300)), target: HALL, fov: 45 },
  { at: 3.21, position: vec(hallWorld(-60, 180, 140)), target: HALL, fov: 45 },
  // …standing in the cold aisle between the racks…
  { at: 3.28, position: vec(hallWorld(-23, 1.7, 0)), target: vec(hallWorld(8, 1.1, 0)), fov: 60 },
  // …overview for the Cortex demo (held while you play)…
  { at: 3.35, position: vec(hallWorld(-20, 24, 24)), target: vec(hallWorld(2, -9, 5)), fov: 45 },
  { at: 3.55, position: vec(hallWorld(-16, 26, 27)), target: vec(hallWorld(2, -9, 5)), fov: 45 },
  // …then all the way out: the land becomes the globe, every region linked
  { at: 3.63, position: vec(aboveHall(-600, 3500, 2800)), target: HALL, fov: 45 },
  { at: 3.73, position: orbit([0.05, 1, 0.6], 1.9), target: CENTRE, fov: 40 },
  { at: 3.86, position: orbit([0.05, 1, 0.42], 3.7), target: CENTRE, fov: 40 },
  { at: 4, position: orbit([-0.5, 1, 0.5], 4.1), target: CENTRE, fov: 40 },
];
