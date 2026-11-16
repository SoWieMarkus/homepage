import { Quaternion, Vector3 } from "three";
import { BIKE_REST, M, phase } from "../bike/rig";

/*
 * Chapter 3 is geography, in metres, with the cyclist's street as the origin
 * ("land" space). The land is the top of a sphere: the cyclist stands on its
 * pole, Hamburg is a street network around them, the wind farm lies a few
 * kilometres away, and flying there follows the curvature. The radius is far
 * smaller than the Earth's on purpose, so the curve reads from the air and the
 * camera can later pull back until the land becomes a globe.
 *
 * Land space → world: scale by M and offset by the parked bike.
 */

/** Radius of the land sphere (m). */
export const RADIUS = 40_000;

/** Progress windows for chapter 3 (spans 2..3). */
export const T = {
  cityNames: [2.12, 2.48],
  park: [2.55, 3.05],
} as const;

const UP = new Vector3(0, 1, 0);

/** Outward normal at land coordinates (x, z), measured as arc length from the origin. */
export function landNormal(x: number, z: number, out = new Vector3()): Vector3 {
  const d = Math.hypot(x, z);
  if (d < 1e-9) return out.copy(UP);
  const phi = d / RADIUS;
  const s = Math.sin(phi) / d;
  return out.set(x * s, Math.cos(phi), z * s);
}

/** Point at land coordinates (x, z) and height h above the surface (land space). */
export function landPoint(x: number, z: number, h = 0, out = new Vector3()): Vector3 {
  // the sphere's centre sits RADIUS below the origin
  landNormal(x, z, out).multiplyScalar(RADIUS + h);
  out.y -= RADIUS;
  return out;
}

/** Rotation that stands an object upright on the surface at (x, z). */
export function landUpright(x: number, z: number, out = new Quaternion()): Quaternion {
  return out.setFromUnitVectors(UP, landNormal(x, z));
}

/** Same as landPoint, but in world space. */
export function worldAt(x: number, z: number, h = 0, out = new Vector3()): Vector3 {
  return landPoint(x, z, h, out).multiplyScalar(M).add(BIKE_REST);
}

/** Small deterministic PRNG so the map looks the same on every visit. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// --- Hamburg as a street network -------------------------------------------------

/** City centre (m), a little north of the cyclist's street. */
export const CENTRE = { x: 120, z: -380 } as const;
/** Lake in the north (the Alster) and the river in the south (the Elbe). */
export const ALSTER = { x0: -60, x1: 260, z0: -900, z1: -560 } as const;
export const ELBE = { z0: 420, z1: 640 } as const;

const inWater = (x: number, z: number) =>
  (x > ALSTER.x0 && x < ALSTER.x1 && z > ALSTER.z0 && z < ALSTER.z1) || (z > ELBE.z0 && z < ELBE.z1);

/** Lines lifted slightly above the ground so they never sink into it. */
const LIFT = 0.6;

type Segment = [number, number, number, number];

/** Split long segments so they follow the curvature, then drape them. */
function drape(segments: Segment[], out: number[], step = 150) {
  const p = new Vector3();
  for (const [x0, z0, x1, z1] of segments) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / step));
    for (let i = 0; i < n; i++) {
      for (const t of [i / n, (i + 1) / n]) {
        landPoint(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, LIFT, p);
        out.push(p.x, p.y, p.z);
      }
    }
  }
}

/** Keep only the parts of a segment that are on land. */
function dry(segments: Segment[], pieces = 8): Segment[] {
  const out: Segment[] = [];
  for (const [x0, z0, x1, z1] of segments) {
    for (let i = 0; i < pieces; i++) {
      const a = i / pieces;
      const b = (i + 1) / pieces;
      const mx = x0 + (x1 - x0) * ((a + b) / 2);
      const mz = z0 + (z1 - z0) * ((a + b) / 2);
      if (!inWater(mx, mz))
        out.push([x0 + (x1 - x0) * a, z0 + (z1 - z0) * a, x0 + (x1 - x0) * b, z0 + (z1 - z0) * b]);
    }
  }
  return out;
}

export interface StreetNetwork {
  /** ring roads, arterials, the cyclist's street and the road to the wind farm */
  major: Float32Array;
  /** local streets */
  minor: Float32Array;
}

/**
 * Hamburg, roughly: ring roads around the centre, arterials radiating out,
 * an organic mesh of local streets, and the road out to the wind farm.
 * Returned as line-segment vertex pairs in land space, draped on the sphere.
 */
export function streetNetwork(seed = 20231215): StreetNetwork {
  const rand = mulberry32(seed);
  const major: Segment[] = [];
  const minor: Segment[] = [];

  // the cyclist's street, straight through the origin along x
  major.push([-900, 0, 900, 0]);

  // ring roads
  for (const r of [420, 900, 1500]) {
    const n = Math.round(r / 40);
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2;
      const a1 = ((i + 1) / n) * Math.PI * 2;
      const w = (a: number) => r * (1 + 0.06 * Math.sin(a * 3 + r));
      major.push([
        CENTRE.x + Math.cos(a0) * w(a0),
        CENTRE.z + Math.sin(a0) * w(a0),
        CENTRE.x + Math.cos(a1) * w(a1),
        CENTRE.z + Math.sin(a1) * w(a1),
      ]);
    }
  }

  // arterials, slightly wiggly, from the inner ring outwards
  for (let k = 0; k < 11; k++) {
    let a = (k / 11) * Math.PI * 2 + rand() * 0.2;
    let x = CENTRE.x + Math.cos(a) * 420;
    let z = CENTRE.z + Math.sin(a) * 420;
    for (let s = 0; s < 14; s++) {
      a += (rand() - 0.5) * 0.12;
      const nx = x + Math.cos(a) * 160;
      const nz = z + Math.sin(a) * 160;
      major.push([x, z, nx, nz]);
      x = nx;
      z = nz;
    }
  }

  // local streets: a jittered lattice, thinned out, densest near the centre
  const pitch = 110;
  const reach = 1800;
  const nodes = new Map<string, [number, number]>();
  const node = (i: number, j: number) => {
    const key = `${i}:${j}`;
    let n = nodes.get(key);
    if (!n) {
      n = [CENTRE.x + i * pitch + (rand() - 0.5) * 50, CENTRE.z + j * pitch + (rand() - 0.5) * 50];
      nodes.set(key, n);
    }
    return n;
  };
  const span = Math.ceil(reach / pitch);
  for (let i = -span; i <= span; i++) {
    for (let j = -span; j <= span; j++) {
      const [x, z] = node(i, j);
      const dist = Math.hypot(x - CENTRE.x, z - CENTRE.z);
      if (dist > reach) continue;
      const keep = 0.75 - (dist / reach) * 0.45;
      for (const [di, dj] of [
        [1, 0],
        [0, 1],
      ] as const) {
        if (rand() > keep) continue;
        const [x2, z2] = node(i + di, j + dj);
        minor.push([x, z, x2, z2]);
      }
    }
  }

  // the road out of town to the wind farm
  major.push([900, 0, PARK.x - 600, PARK.z + 300]);

  const majorOut: number[] = [];
  const minorOut: number[] = [];
  drape(dry(major), majorOut);
  drape(dry(minor, 2), minorOut);
  return { major: new Float32Array(majorOut), minor: new Float32Array(minorOut) };
}

// --- wind farm -----------------------------------------------------------------

/** Centre of the wind farm (m), north-east of the city. */
export const PARK = new Vector3(6200, 0, -2100);
export const TURBINE = { hub: 100, rotor: 60, ratedMW: 4.2 } as const;

/** 3 × 3 staggered layout around the park centre (land x, z). */
export function turbinePositions(): [number, number][] {
  const out: [number, number][] = [];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      out.push([PARK.x + (col - 1) * 480 + (row % 2) * 160, PARK.z + (row - 1) * 420]);
    }
  }
  return out;
}

/** Field boundaries around the wind farm, as draped line segments. */
export function fieldLines(seed = 7): Float32Array {
  const rand = mulberry32(seed);
  const segs: Segment[] = [];
  const x0 = PARK.x - 2400;
  const z0 = PARK.z - 1800;
  for (let i = 0; i <= 12; i++) segs.push([x0 + i * 400 + (rand() - 0.5) * 60, z0, x0 + i * 400, z0 + 3600]);
  for (let j = 0; j <= 9; j++) segs.push([x0, z0 + j * 400, x0 + 4800, z0 + j * 400 + (rand() - 0.5) * 60]);
  const out: number[] = [];
  drape(segs, out, 200);
  return new Float32Array(out);
}

/** Simulated wind at a turbine (m/s): gusty but smooth. */
export function windSpeed(t: number, i: number): number {
  return 8.5 + 2.6 * Math.sin(t * 0.21 + i * 0.9) + 0.9 * Math.sin(t * 1.3 + i * 2.1);
}

/** Simplified power curve: cut-in 3 m/s, rated at 12 m/s (MW). */
export function power(v: number): number {
  const x = Math.min(1, Math.max(0, (v - 3) / 9));
  return TURBINE.ratedMW * x ** 3;
}

/** Rotor speed (rpm). */
export function rotorRpm(v: number): number {
  return v < 3 ? 0 : 5 + 7 * Math.min(1, (v - 3) / 9);
}

/** 0..1 presence of the city names. */
export const cityNames = (p: number) =>
  phase([T.cityNames[0], T.cityNames[0] + 0.06], p) * (1 - phase([T.cityNames[1] - 0.06, T.cityNames[1]], p));

/** 0..1 how interactive / annotated the wind farm is. */
export const parkPresence = (p: number) =>
  phase([T.park[0], T.park[0] + 0.06], p) * (1 - phase([T.park[1] - 0.06, T.park[1]], p));

export { inWater };
