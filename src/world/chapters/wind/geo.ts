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
  /** the city grows out from the cyclist while the camera climbs away */
  cityReveal: [2.0, 2.45],
  cityNames: [2.12, 2.48],
  /** the cyclist rides their route; each signal turns green just before they reach it… */
  greenWave: [2.15, 2.3],
  /** …then the traffic in the rest of the city flows green too */
  allGreen: [2.29, 2.325],
  /** part of the city lifts off and flies along the curve to the wind farm… */
  morph: [2.33, 2.56],
  /** …where the points become the turbines' digital twin */
  twinWire: [2.53, 2.59],
  twinSolid: [2.56, 2.62],
  settle: [2.57, 2.63],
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

/** Radius of a ring road at angle a: round, with a gentle wobble. */
const ringRadius = (r: number, a: number) => r * (1 + 0.06 * Math.sin(a * 3 + r));
/** Angle on the inner ring where the cyclist rides (heading +x, the ring's tangent there). */
const RING_START = Math.PI / 2;
const INNER_RING = 420;

/** City centre (m): placed so the inner ring road runs right through the cyclist. */
export const CENTRE = { x: 0, z: -ringRadius(INNER_RING, RING_START) } as const;

type Segment = [number, number, number, number];

/** Points in land coordinates, draped on the GPU. */
export interface PointSet {
  /** (x, z, random) triples */
  position: Float32Array;
  /**
   * Distance along the street the point lies on (m), signed by the street's
   * direction of travel, so light can run along it like traffic.
   */
  along: Float32Array;
  /** metres along the cyclist's route for points on it, -1 elsewhere */
  route: Float32Array;
}

/**
 * Scatter points along segments, as a laser scan of a street would: a few
 * metres apart, jittered across the street. Segments that
 * continue one another form one street and share a running distance.
 */
function scan(
  segments: Segment[],
  spacing: number,
  jitter: number,
  rand: () => number,
  routeStart: (index: number) => number | undefined = () => undefined,
): PointSet {
  const position: number[] = [];
  const along: number[] = [];
  const route: number[] = [];
  let run = 0;
  let sign = 1;
  let prev: Segment | null = null;
  for (const [index, seg] of segments.entries()) {
    const [x0, z0, x1, z1] = seg;
    const start = routeStart(index);
    if (!prev || prev[2] !== x0 || prev[3] !== z0) {
      // a new street: random start and direction of travel
      run = rand() * 1000;
      sign = rand() < 0.5 ? -1 : 1;
    }
    prev = seg;
    const len = Math.hypot(x1 - x0, z1 - z0);
    if (len < 1e-6) continue;
    const nx = -(z1 - z0) / len;
    const nz = (x1 - x0) / len;
    const n = Math.max(1, Math.round(len / spacing));
    for (let i = 0; i < n; i++) {
      const t = (i + rand()) / n;
      const j = (rand() - 0.5) * 2 * jitter;
      const x = x0 + (x1 - x0) * t + nx * j;
      const z = z0 + (z1 - z0) * t + nz * j;
      position.push(x, z, rand());
      along.push(sign * (run + t * len));
      route.push(start === undefined ? -1 : start + t * len);
    }
    run += len;
  }
  return {
    position: new Float32Array(position),
    along: new Float32Array(along),
    route: new Float32Array(route),
  };
}

export interface StreetCloud {
  /** ring roads and arterials (the cyclist's route among them) */
  major: PointSet;
  /** local streets */
  minor: PointSet;
}

/** Point on a ring road around the centre. */
const ringAt = (r: number, a: number): [number, number] => [
  CENTRE.x + Math.cos(a) * ringRadius(r, a),
  CENTRE.z + Math.sin(a) * ringRadius(r, a),
];

interface Roads {
  major: Segment[];
  minor: Segment[];
  /** route distance (m) at the start of each major segment on the route */
  route: Map<number, number>;
  routeLength: number;
}

/**
 * Hamburg, roughly: ring roads around the centre, arterials radiating out and
 * an organic mesh of local streets. The cyclist rides on the inner ring; their
 * route follows it, then turns onto the arterial heading out towards the wind
 * farm (east).
 */
function buildRoads(rand: () => number): Roads {
  const major: Segment[] = [];
  const minor: Segment[] = [];

  // ring roads, starting under the cyclist and running with them (angle decreasing)
  const inner: number[] = [];
  for (const r of [INNER_RING, 900, 1500]) {
    const n = Math.round((2 * Math.PI * r) / 60);
    for (let i = 0; i < n; i++) {
      const a0 = RING_START - (i / n) * Math.PI * 2;
      const a1 = RING_START - ((i + 1) / n) * Math.PI * 2;
      if (r === INNER_RING) inner.push(major.length);
      major.push([...ringAt(r, a0), ...ringAt(r, a1)]);
    }
  }

  // arterials, slightly wiggly, from the inner ring outwards
  const arterials: number[][] = [];
  const starts: number[] = [];
  for (let k = 0; k < 11; k++) {
    let a = (k / 11) * Math.PI * 2 + rand() * 0.2;
    starts.push(a);
    let x = CENTRE.x + Math.cos(a) * INNER_RING;
    let z = CENTRE.z + Math.sin(a) * INNER_RING;
    const indices: number[] = [];
    for (let s = 0; s < 14; s++) {
      a += (rand() - 0.5) * 0.12;
      const nx = x + Math.cos(a) * 160;
      const nz = z + Math.sin(a) * 160;
      indices.push(major.length);
      major.push([x, z, nx, nz]);
      x = nx;
      z = nz;
    }
    arterials.push(indices);
  }

  // the route: along the inner ring until the eastern arterial (k = 0), a short
  // link onto it, then out along it towards the wind farm
  const route = new Map<number, number>();
  let distance = 0;
  const follow = (index: number) => {
    const [x0, z0, x1, z1] = major[index]!;
    route.set(index, distance);
    distance += Math.hypot(x1 - x0, z1 - z0);
  };
  const turn = starts[0]!;
  const step = (Math.PI * 2) / inner.length;
  for (let i = 0; RING_START - (i + 1) * step >= turn; i++) follow(inner[i]!);
  const ringEnd = major[route.size > 0 ? inner[route.size - 1]! : inner[0]!]!;
  const arterial = major[arterials[0]![0]!]!;
  major.push([ringEnd[2], ringEnd[3], arterial[0], arterial[1]]);
  follow(major.length - 1);
  for (const index of arterials[0]!) follow(index);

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

  return { major, minor, route, routeLength: distance };
}

const STREET_SEED = 20231215;

/** Hamburg's streets, scanned into points. */
export function streetCloud(seed = STREET_SEED): StreetCloud {
  const rand = mulberry32(seed);
  const roads = buildRoads(rand);
  return {
    major: scan(roads.major, 4, 3, rand, (i) => roads.route.get(i)),
    minor: scan(roads.minor, 7, 1.5, rand),
  };
}

/** How far (m) from the cyclist the city has appeared: 0 until the camera leaves the bike. */
export const CITY_REACH = 9000;
export const revealRadius = (p: number) => CITY_REACH * phase(T.cityReveal, p) ** 1.5;
/** The cyclist's route through the city: its length (m) and a signal every `spacing` metres. */
export const ROUTE = { length: buildRoads(mulberry32(STREET_SEED)).routeLength, spacing: 150 } as const;

/** Where the cyclist is on their route (m) at progress p. */
export const riderOnRoute = (p: number) => ROUTE.length * phase(T.greenWave, p);
/** How far ahead of the cyclist (m) a signal turns green. */
export const SIGNAL_LEAD = ROUTE.spacing * 0.6;
/** Is the signal at route distance `at` green at progress p? */
export const signalGreen = (at: number, p: number) => riderOnRoute(p) >= at - SIGNAL_LEAD;
/** 0..1 how far the rest of the city's traffic has turned green. */
export const allGreen = (p: number) => phase(T.allGreen, p);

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
