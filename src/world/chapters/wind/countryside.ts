import { mulberry32, PARK } from "./geo";

/*
 * The countryside around the wind farm (land coordinates, metres): gentle
 * hills, a patchwork of fields with hedgerows, a few woods and trees along
 * the hedges. Pure data; Landscape.tsx draws it.
 */

/** The patch of land that gets hills and fields; it fades into flat ground at its edges. */
export const TERRAIN = {
  x0: PARK.x - 3200,
  x1: PARK.x + 3200,
  z0: PARK.z - 3000,
  z1: PARK.z + 3000,
  /** how far in from the edge the hills rise (m) */
  fade: 1100,
  /** tallest hills (m) */
  amplitude: 42,
} as const;

/** Small integer hash → 0..1, so the hills look the same on every visit. */
function hash(ix: number, iz: number): number {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const smooth = (t: number) => t * t * (3 - 2 * t);

/** Smooth value noise, 0..1. */
function noise(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = smooth(x - ix);
  const fz = smooth(z - iz);
  const a = hash(ix, iz);
  const b = hash(ix + 1, iz);
  const c = hash(ix, iz + 1);
  const d = hash(ix + 1, iz + 1);
  return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
}

/** 0 at the edge of the terrain patch, 1 well inside it. */
function inland(x: number, z: number): number {
  const t = TERRAIN;
  const d = Math.min(x - t.x0, t.x1 - x, z - t.z0, t.z1 - z);
  return d <= 0 ? 0 : smooth(Math.min(1, d / t.fade));
}

/** Height of the land (m) above the sphere at land (x, z): hills around the wind farm, flat elsewhere. */
export function terrainHeight(x: number, z: number): number {
  const mask = inland(x, z);
  if (mask === 0) return 0;
  const n =
    0.62 * noise(x / 1500, z / 1500) +
    0.28 * noise(x / 620 + 7.3, z / 620 - 2.1) +
    0.1 * noise(x / 230, z / 230);
  return TERRAIN.amplitude * mask * n;
}

export type FieldKind = "crop" | "meadow" | "wood";

export interface Field {
  /** corners (land x, z), counter-clockwise */
  corners: [number, number][];
  kind: FieldKind;
  /** index into the colour set of its kind */
  shade: number;
  /** drill rows run along x (0) or z (1) */
  rows: 0 | 1;
}

const FIELD = 380;

/** A jittered grid of fields over the terrain patch. */
export function fieldLayout(seed = 7): Field[] {
  const rand = mulberry32(seed);
  const t = TERRAIN;
  const nx = Math.ceil((t.x1 - t.x0) / FIELD);
  const nz = Math.ceil((t.z1 - t.z0) / FIELD);
  // shared, jittered corners so neighbouring fields meet without gaps
  const corner: [number, number][][] = [];
  for (let i = 0; i <= nx; i++) {
    corner.push([]);
    for (let j = 0; j <= nz; j++) {
      const edge = i === 0 || j === 0 || i === nx || j === nz;
      const jitter = edge ? 0 : FIELD * 0.28;
      corner[i]!.push([
        t.x0 + i * FIELD + (rand() - 0.5) * jitter,
        t.z0 + j * FIELD + (rand() - 0.5) * jitter,
      ]);
    }
  }
  const fields: Field[] = [];
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < nz; j++) {
      const r = rand();
      const kind: FieldKind = r < 0.1 ? "wood" : r < 0.38 ? "meadow" : "crop";
      fields.push({
        corners: [corner[i]![j]!, corner[i + 1]![j]!, corner[i + 1]![j + 1]!, corner[i]![j + 1]!],
        kind,
        shade: Math.floor(rand() * 4),
        rows: rand() < 0.5 ? 0 : 1,
      });
    }
  }
  return fields;
}

/** Point inside a quad from two 0..1 parameters (bilinear). */
function inQuad(c: [number, number][], u: number, v: number): [number, number] {
  const [a, b, d, e] = c as [[number, number], [number, number], [number, number], [number, number]];
  const x0 = a[0] + (b[0] - a[0]) * u;
  const z0 = a[1] + (b[1] - a[1]) * u;
  const x1 = e[0] + (d[0] - e[0]) * u;
  const z1 = e[1] + (d[1] - e[1]) * u;
  return [x0 + (x1 - x0) * v, z0 + (z1 - z0) * v];
}

/**
 * Trees as (x, z, scale) triples: woods fill their fields, single trees line
 * the hedgerows. None stand right at a turbine.
 */
export function treeSpots(fields: Field[], turbines: [number, number][], seed = 19): Float32Array {
  const rand = mulberry32(seed);
  const out: number[] = [];
  const clear = (x: number, z: number) => turbines.every(([tx, tz]) => Math.hypot(x - tx, z - tz) > 45);
  const add = (x: number, z: number, s: number) => {
    if (inland(x, z) > 0.15 && clear(x, z)) out.push(x, z, s);
  };
  for (const f of fields) {
    if (f.kind === "wood") {
      for (let k = 0; k < 200; k++) add(...inQuad(f.corners, rand(), rand()), 0.8 + rand() * 0.6);
    }
    // hedgerow along the field's top and left edge (each edge belongs to one field)
    for (const [a, b] of [
      [f.corners[0]!, f.corners[1]!],
      [f.corners[0]!, f.corners[3]!],
    ] as const) {
      const n = Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / 32);
      for (let k = 0; k < n; k++) {
        if (rand() > 0.32) continue;
        const s = (k + rand()) / n;
        add(a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, 0.7 + rand() * 0.7);
      }
    }
  }
  return new Float32Array(out);
}
