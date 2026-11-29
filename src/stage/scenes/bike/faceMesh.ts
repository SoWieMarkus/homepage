/*
 * A face mesh in the style of MediaPipe Face Mesh: a dense grid of landmarks
 * over the face, joined into a triangle tessellation, with brighter contours
 * for the face oval, eyes, brows and lips, and an iris per eye.
 *
 * Built procedurally (not MediaPipe's own data): an oval grid laid onto the
 * front of the head, with a nose, eye sockets, lips and chin pushed in or out.
 * Head-local metres: the face looks along +x, up is +y, the rider's left is +z.
 */

/** Half sizes of the face: height, width, depth of the head's front. */
const FACE = { h: 0.118, w: 0.078, depth: 0.1 } as const;
const COLS = 21;
const ROWS = 25;

export interface FaceMesh {
  /** xyz per landmark */
  points: Float32Array;
  /** pairs of landmark indices: the tessellation */
  mesh: Uint16Array;
  /** pairs of landmark indices: oval, eyes, brows, lips (drawn brighter) */
  contours: Uint16Array;
  /** grid coordinates (u across, v up, both −1..1) per landmark */
  uv: Float32Array;
}

const bump = (u: number, v: number, cu: number, cv: number, su: number, sv: number) =>
  Math.exp(-(((u - cu) / su) ** 2) - ((v - cv) / sv) ** 2);

/** Point on the face surface for grid coordinates u (across) and v (up). */
export function faceSurface(u: number, v: number): [number, number, number] {
  // a slightly flattened ellipsoid front…
  const curve = Math.sqrt(Math.max(0, 1 - 0.8 * u * u - 0.45 * v * v));
  let x = FACE.depth * (0.35 + 0.65 * curve);
  // …with a nose, eye sockets, lips and a chin
  x += 0.03 * bump(u, v, 0, -0.08, 0.16, 0.32);
  x -= 0.012 * (bump(u, v, 0.42, 0.22, 0.2, 0.12) + bump(u, v, -0.42, 0.22, 0.2, 0.12));
  x += 0.008 * bump(u, v, 0, -0.5, 0.3, 0.09);
  x += 0.006 * bump(u, v, 0, -0.85, 0.35, 0.12);
  return [x, v * FACE.h, u * FACE.w];
}

/** Inside the face oval (narrower towards the chin). */
export const insideOval = (u: number, v: number) => {
  const width = v < 0 ? 1 - 0.32 * v * v : 1 - 0.12 * v * v;
  return (u / width) ** 2 + v * v <= 1.0001;
};

type Contour = [number, number][];

function ellipse(cu: number, cv: number, ru: number, rv: number, n: number): Contour {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [cu + ru * Math.cos(a), cv + rv * Math.sin(a)];
  });
}

/** An eyebrow on side `s` (1 = rider's left). */
const brow = (s: number): Contour =>
  Array.from({ length: 6 }, (_, i) => {
    const t = i / 5;
    return [s * (0.18 + 0.5 * t), 0.42 + 0.06 * Math.sin(Math.PI * t)];
  });

/** Contours in grid coordinates (closed unless noted). */
function contourShapes(): { shape: Contour; closed: boolean }[] {
  const oval: Contour = Array.from({ length: 36 }, (_, i) => {
    const a = (i / 36) * Math.PI * 2;
    const v = Math.sin(a);
    const width = v < 0 ? 1 - 0.32 * v * v : 1 - 0.12 * v * v;
    return [Math.cos(a) * width * 0.99, v * 0.99];
  });
  return [
    { shape: oval, closed: true },
    { shape: ellipse(0.42, 0.22, 0.2, 0.075, 16), closed: true },
    { shape: ellipse(-0.42, 0.22, 0.2, 0.075, 16), closed: true },
    { shape: brow(1), closed: false },
    { shape: brow(-1), closed: false },
    { shape: ellipse(0, -0.5, 0.3, 0.085, 20), closed: true },
    { shape: ellipse(0, -0.5, 0.2, 0.025, 12), closed: true },
  ];
}

/** The whole mesh: grid landmarks, tessellation, then the contour landmarks. */
export function faceMesh(): FaceMesh {
  const pts: number[] = [];
  const uvs: number[] = [];
  const grid = new Map<string, number>();
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      // every other row shifted half a cell, like MediaPipe's irregular triangles
      const u = -1 + (2 * (c + (r % 2) * 0.5)) / (COLS - 1);
      const v = -1 + (2 * r) / (ROWS - 1);
      if (!insideOval(u, v)) continue;
      grid.set(`${r}:${c}`, pts.length / 3);
      pts.push(...faceSurface(u, v));
      uvs.push(u, v);
    }
  }

  const mesh: number[] = [];
  const link = (a?: number, b?: number) => {
    if (a !== undefined && b !== undefined) mesh.push(a, b);
  };
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const here = grid.get(`${r}:${c}`);
      link(here, grid.get(`${r}:${c + 1}`));
      // the row above is shifted: link to the two neighbours there
      const shift = r % 2;
      link(here, grid.get(`${r + 1}:${c - 1 + shift}`));
      link(here, grid.get(`${r + 1}:${c + shift}`));
    }
  }

  const contours: number[] = [];
  for (const { shape, closed } of contourShapes()) {
    const start = pts.length / 3;
    for (const [u, v] of shape) {
      pts.push(...faceSurface(u, v));
      uvs.push(u, v);
    }
    const n = shape.length;
    for (let i = 0; i < (closed ? n : n - 1); i++) contours.push(start + i, start + ((i + 1) % n));
  }

  return {
    points: new Float32Array(pts),
    mesh: new Uint16Array(mesh),
    contours: new Uint16Array(contours),
    uv: new Float32Array(uvs),
  };
}

/** Eye centres in grid coordinates (for the irises). */
export const EYES = [
  [0.42, 0.22],
  [-0.42, 0.22],
] as const;

/** Iris landmarks (centre + 4 around, like MediaPipe's refined irises), looking up/down by `pitch`. */
export function irises(pitch: number, out: Float32Array): void {
  let k = 0;
  for (const [cu, cv] of EYES) {
    const v0 = cv + Math.max(-0.05, Math.min(0.04, pitch * 0.06));
    const ring: [number, number][] = [
      [cu, v0],
      [cu + 0.07, v0],
      [cu - 0.07, v0],
      [cu, v0 + 0.05],
      [cu, v0 - 0.05],
    ];
    for (const [u, v] of ring) {
      const [x, y, z] = faceSurface(u, v);
      out[k++] = x + 0.002;
      out[k++] = y;
      out[k++] = z;
    }
  }
}
