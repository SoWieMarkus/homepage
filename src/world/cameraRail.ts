import { smoothstep } from "../story/progress";
import { Vector3 } from "three";
import { bikeToWorld, M } from "./chapters/bike/rig";
import { COLS } from "./chapters/cloud/cortex";
import { geoDirection, geoWorld, GLOBE_CENTRE, hallWorld } from "./chapters/cloud/earth";
import { followPose } from "./chapters/cloud/bundle";
import { AISLE, colX } from "./chapters/cloud/hall";
import { T } from "./chapters/cloud/timing";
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

/** World-space key from bike metres (forward +x, right +z), with the bike parked. */
const bike = (x: number, y: number, z: number): Vec3 => vec(bikeToWorld([x, y, z]));

/** Same, relative to the wind farm centre. */
const park = (x: number, h: number, z: number) => land(PARK.x + x, h, PARK.z + z);

const vec = (v: Vector3): Vec3 => [v.x, v.y, v.z];
const CENTRE = vec(GLOBE_CENTRE);
const HALL = vec(hallWorld(0, 0, 0));

/** World-space key h metres above a latitude/longitude. */
const geo = (lat: number, lon: number, h = 0): Vec3 => vec(geoWorld(lat, lon, h));

/** Camera in orbit above a latitude/longitude, distance from the centre in globe radii. */
function orbitAbove(lat: number, lon: number, radii: number): Vec3 {
  const d = geoDirection(lat, lon).multiplyScalar(radii * RADIUS * M);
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
  { at: 1.06, position: [10.8, 2.4, 4.8], target: [-1.2, -0.3, 0], fov: 45 },
  // over the rider's shoulder: the phone in the middle of the picture
  { at: 1.11, position: bike(-0.16, 1.86, 0.46), target: bike(0.41, 1.1, 0), fov: 40 },
  { at: 1.16, position: bike(-0.12, 1.84, 0.42), target: bike(0.41, 1.1, 0), fov: 38 },
  // looking up with the rider: the red light ahead comes closer, turns green
  { at: 1.21, position: bike(0.32, 1.56, 0.1), target: bike(25, 5.0, 1.0), fov: 50 },
  { at: 1.31, position: bike(0.34, 1.56, 0.08), target: bike(12, 5.4, 0.8), fov: 52 },
  // through the rider's eyes (the visitor may look around)
  // (a little behind the eyes; look down to the phone or up the street)
  { at: 1.37, position: bike(0.12, 1.55, 0), target: bike(3.0, 0.4, 0), fov: 66 },
  { at: 1.49, position: bike(0.12, 1.55, 0), target: bike(3.0, 0.4, 0), fov: 66 },
  // third person: watch them pedal
  { at: 1.56, position: bike(0.6, 1.2, 3.6), target: bike(0.05, 0.85, 0), fov: 40 },
  { at: 1.66, position: bike(-0.4, 1.4, 3.4), target: bike(0.05, 0.9, 0), fov: 40 },
  // the twin lab: face and phone at (0, 0, 0)
  { at: 1.8, position: [7.4, 4.6, 14.8], target: [-1.7, 1.2, 0], fov: 40 },
  { at: 1.9, position: [8.0, 5.0, 15.8], target: [-1.7, 1.2, 0], fov: 40 },
  { at: 2, position: [6.0, 4.6, 11], target: [-0.9, 2.1, 0], fov: 40 },
  // digital twins: straight up from the street, our route below with its
  // signals turning green, then Hamburg shrinks below…
  { at: 2.07, position: land(-10, 70, 45), target: land(60, 0, 0), fov: 45 },
  { at: 2.16, position: land(-60, 320, 380), target: land(250, 0, -120), fov: 45 },
  { at: 2.24, position: land(1100, 1100, 1200), target: land(1650, 0, -450), fov: 45 },
  { at: 2.29, position: land(1500, 1300, 1300), target: land(1950, 0, -450), fov: 45 },
  // …the whole city in view while it peels away towards the wind farm…
  { at: 2.33, position: land(800, 1500, 1350), target: land(800, 0, -450), fov: 45 },
  { at: 2.43, position: land(500, 1600, 1300), target: land(700, 0, -550), fov: 45 },
  // …then follow the stream along the curve of the land: the horizon bends,
  // the wind farm comes up over it
  { at: 2.48, position: land(2000, 1900, 700), target: land(4800, 0, -1500), fov: 45 },
  { at: 2.53, position: land(3900, 1300, -300), target: land(6000, 0, -1900), fov: 45 },
  { at: 2.62, position: park(-1150, 380, 1050), target: park(0, 70, 0), fov: 45 },
  { at: 2.85, position: park(-550, 300, 1250), target: park(100, 80, 0), fov: 45 },
  { at: 3, position: park(150, 420, 1350), target: park(100, 80, 0), fov: 45 },
  // cloud: the wind farm dissolves into points again…
  { at: 3.035, position: park(-750, 260, 950), target: park(0, 80, 0), fov: 45 },
  // …which bundle into a fibre of light; the camera rides along to Walldorf…
  { at: T.follow[0], ...followPose(T.follow[0]) },
  { at: T.follow[1], ...followPose(T.follow[1]) },
  // …the points land on the server fronts as the racks rise…
  { at: 3.22, position: vec(hallWorld(-16, 40, 30)), target: vec(hallWorld(0, 0, 0)), fov: 45 },
  // …and down into the aisle between the racks
  {
    at: 3.255,
    position: vec(hallWorld(AISLE.x + 0.4, 1.65, AISLE.z)),
    target: vec(hallWorld(colX(COLS - 1) + 2, 1.1, AISLE.z)),
    fov: 62,
  },
  {
    at: 3.29,
    position: vec(hallWorld(AISLE.x + 1.4, 1.65, AISLE.z)),
    target: vec(hallWorld(colX(COLS - 1) + 2, 1.1, AISLE.z)),
    fov: 62,
  },
  // …overview for the Cortex demo (held while you play)…
  // (from the side every rack faces, so each server that slides out is in sight)
  { at: 3.34, position: vec(hallWorld(-5.5, 6.2, 12.5)), target: vec(hallWorld(-1.2, -1.6, -1.8)), fov: 45 },
  { at: 3.55, position: vec(hallWorld(-5, 6.6, 13.2)), target: vec(hallWorld(-1.2, -1.6, -1.8)), fov: 45 },
  // …then straight up out of the hall: Walldorf from above…
  { at: 3.6, position: vec(hallWorld(-6, 140, 60)), target: HALL, fov: 45 },
  { at: 3.645, position: geo(48.75, 8.64, 2600), target: geo(49.3, 8.64), fov: 45 },
  // …Germany, with its three regions (seen from the south, north up)…
  { at: 3.7, position: geo(46.9, 10.3, 11500), target: geo(51.0, 10.3), fov: 45 },
  { at: 3.75, position: geo(46.4, 10.3, 13500), target: geo(51.0, 10.3), fov: 45 },
  // …and out until it is the whole globe, every region linked; then it turns
  { at: 3.86, position: orbitAbove(36, 12, 2.4), target: CENTRE, fov: 40 },
  { at: 4, position: orbitAbove(28, 4, 3.6), target: CENTRE, fov: 40 },
];
