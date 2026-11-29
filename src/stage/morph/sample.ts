/*
 * Turning scenes into point clouds of a fixed size, so any scene can fly
 * into any other one. Pure functions on flat arrays (xyz per point,
 * 9 floats per triangle); collect.ts reads them out of three.js objects.
 */

type Rand = () => number;

/** `n` points spread over a triangle soup, uniform by area. */
export function sampleTriangles(tris: Float32Array, n: number, rand: Rand): Float32Array {
  const count = Math.floor(tris.length / 9);
  const out = new Float32Array(n * 3);
  if (count === 0) return out;

  const cumulative = new Float64Array(count);
  let total = 0;
  for (let i = 0; i < count; i++) {
    const o = i * 9;
    const ux = tris[o + 3]! - tris[o]!;
    const uy = tris[o + 4]! - tris[o + 1]!;
    const uz = tris[o + 5]! - tris[o + 2]!;
    const vx = tris[o + 6]! - tris[o]!;
    const vy = tris[o + 7]! - tris[o + 1]!;
    const vz = tris[o + 8]! - tris[o + 2]!;
    const cx = uy * vz - uz * vy;
    const cy = uz * vx - ux * vz;
    const cz = ux * vy - uy * vx;
    total += Math.sqrt(cx * cx + cy * cy + cz * cz) / 2;
    cumulative[i] = total;
  }

  for (let p = 0; p < n; p++) {
    // binary search the triangle
    const r = rand() * total;
    let lo = 0;
    let hi = count - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cumulative[mid]! < r) lo = mid + 1;
      else hi = mid;
    }
    let a = rand();
    let b = rand();
    if (a + b > 1) {
      a = 1 - a;
      b = 1 - b;
    }
    const o = lo * 9;
    for (let k = 0; k < 3; k++) {
      const p0 = tris[o + k]!;
      out[p * 3 + k] = p0 + a * (tris[o + 3 + k]! - p0) + b * (tris[o + 6 + k]! - p0);
    }
  }
  return out;
}

/** Points scattered in a thick shell, for scenes with nothing solid (the starfield). */
export function shell(n: number, inner: number, outer: number, rand: Rand): Float32Array {
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const z = rand() * 2 - 1;
    const phi = rand() * Math.PI * 2;
    const s = Math.sqrt(1 - z * z);
    const r = inner + (outer - inner) * Math.sqrt(rand());
    out[i * 3] = Math.cos(phi) * s * r;
    out[i * 3 + 1] = z * r;
    out[i * 3 + 2] = Math.sin(phi) * s * r;
  }
  return out;
}

/**
 * The same points, reordered bottom to top (ties left to right). Pairing two
 * clouds in this order makes the flight read as layers lifting off and
 * settling, instead of a random swarm.
 */
export function byHeight(points: Float32Array): Float32Array {
  const n = points.length / 3;
  const order = Array.from({ length: n }, (_, i) => i);
  order.sort((i, j) => points[i * 3 + 1]! - points[j * 3 + 1]! || points[i * 3]! - points[j * 3]!);
  const out = new Float32Array(points.length);
  order.forEach((src, dst) => {
    out[dst * 3] = points[src * 3]!;
    out[dst * 3 + 1] = points[src * 3 + 1]!;
    out[dst * 3 + 2] = points[src * 3 + 2]!;
  });
  return out;
}

/** Points on the ground (y = 0) in a disc, denser towards the middle. */
export function disc(n: number, radius: number, rand: Rand): Float32Array {
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const r = radius * rand();
    const a = rand() * Math.PI * 2;
    out[i * 3] = Math.cos(a) * r;
    out[i * 3 + 1] = 0;
    out[i * 3 + 2] = Math.sin(a) * r;
  }
  return out;
}
