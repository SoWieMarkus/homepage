import { Quaternion, Vector3 } from "three";
import type { ScanState } from "../../scan/scanMaterial";
import { phase } from "../bike/rig";
import { T as T_CLOUD } from "../cloud/timing";
import {
  CENTRE,
  landPoint,
  landUpright,
  mulberry32,
  PARK,
  type StreetCloud,
  T,
  turbinePositions,
} from "./geo";
import { terrainHeight } from "./countryside";
import { turbineSurfacePoint } from "./turbine";

/*
 * The hand-off from Hamburg to the wind farm: every one of the city's points
 * lifts off, flies along the curve of the land and lands on the turbines,
 * which the scan then builds as their digital twin. Hamburg is gone with them.
 */

export const MORPH = {
  /** departures are spread over the first `lead` of the morph… */
  lead: 0.55,
  /** …and each flight takes this long (lead + flight = 1) */
  flight: 0.45,
  /**
   * Waypoints (land x, z) every flight bends through: out of the city towards
   * the wind farm, then just short of it. They bundle the flights into one
   * stream along the curve of the land, which fans out over the turbines.
   */
  gates: [
    [1700, -500],
    [4600, -1500],
  ],
} as const;

const toPark = new Vector3(PARK.x - CENTRE.x, 0, PARK.z - CENTRE.z).normalize();

/**
 * Departure order: the city peels away like a wave, starting on the side that
 * faces the wind farm and ending on the far side, with a little scatter so
 * the edge stays ragged. `cloudMaterial` carries the same maths in GLSL.
 */
export const DEPART = {
  from: [CENTRE.x, CENTRE.z],
  dir: [toPark.x, toPark.z],
  /** half the city's depth along that direction (m) */
  extent: 2800,
  jitter: 0.18,
} as const;

/** When a point at land (x, z) leaves the city, in morph progress (0..1). */
export function departure(x: number, z: number, seed: number): number {
  const along = (x - DEPART.from[0]) * DEPART.dir[0] + (z - DEPART.from[1]) * DEPART.dir[1];
  const order = Math.min(1, Math.max(0, (DEPART.extent - along) / (2 * DEPART.extent)));
  return MORPH.lead * Math.min(1, Math.max(0, order * (1 - DEPART.jitter) + seed * DEPART.jitter));
}

/** 0..1 through the flight phase. */
export const morphProgress = (p: number) => phase(T.morph, p);
/** 0..1 how far the landed points have handed over to the twin. */
export const settleProgress = (p: number) => phase(T.settle, p);
/** 0..1 how built the turbine twin is (1 = solid and spinning). */
export const builtProgress = (p: number) => phase(T.twinSolid, p);

/** The turbines appear only once the points have arrived, and dissolve into points again on the way to the hall. */
export function turbineState(p: number): ScanState {
  const gone = phase(T_CLOUD.dissolve, p);
  if (gone > 0) return { sign: -1, solid: gone, wire: gone, wireOpacity: 0.6 * (1 - gone) };
  return {
    sign: 1,
    wire: phase(T.twinWire, p),
    solid: phase(T.twinSolid, p),
    wireOpacity: 0.35 + 0.45 * (1 - builtProgress(p)),
  };
}

/** Rotor angle each turbine rests at until the twin is complete. */
export const restAngle = (index: number) => index * 0.7;

export interface Stream {
  /** (x, z, random) of the departing city point, as in the street cloud */
  position: Float32Array;
  /** landing spot on a turbine (land-space 3D) */
  target: Float32Array;
  /** (x, z, height above ground) of the landing spot */
  dest: Float32Array;
  /** 1 for points that come from the cyclist's own street */
  route: Float32Array;
}

/** Pair each departing city point with a spot on one of the turbines. */
export function createStream(city: StreetCloud, seed = 4242): Stream {
  const rand = mulberry32(seed);
  const turbines = turbinePositions().map(([x, z], index) => ({
    index,
    x,
    z,
    // the foot of the tower stands on the hills
    ground: terrainHeight(x, z),
    base: landPoint(x, z, terrainHeight(x, z)),
    up: landUpright(x, z, new Quaternion()),
  }));

  const sources: number[] = [];
  const route: number[] = [];
  for (const set of [city.major, city.minor]) {
    const p = set.position;
    for (let i = 0; i < p.length; i += 3) {
      sources.push(p[i]!, p[i + 1]!, p[i + 2]!);
      route.push(set.route[i / 3]!);
    }
  }

  const count = sources.length / 3;
  const target = new Float32Array(count * 3);
  const dest = new Float32Array(count * 3);
  const local = new Vector3();
  for (let i = 0; i < count; i++) {
    const t = turbines[i % turbines.length]!;
    turbineSurfacePoint(restAngle(t.index), rand, local);
    const height = local.y + t.ground;
    local.applyQuaternion(t.up).add(t.base);
    target.set([local.x, local.y, local.z], i * 3);
    dest.set([t.x, t.z, height], i * 3);
  }
  return { position: new Float32Array(sources), target, dest, route: new Float32Array(route) };
}
