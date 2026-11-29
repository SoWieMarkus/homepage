/*
 * The island the twin stands on (metres): a gentle hill with the turbine on
 * top, the PV field on its eastern slope, a ring of trees towards the edge.
 */

export const ISLAND_RADIUS = 175;

/** Ground height at (x, z). */
export function hill(x: number, z: number): number {
  const r = Math.hypot(x, z);
  const dome = 7 * Math.exp(-(r * r) / (95 * 95));
  const ripple = 1.4 * Math.sin(x * 0.031 + 0.6) * Math.cos(z * 0.027);
  // the island rounds off towards its rim
  const rim = -10 * Math.max(0, (r - ISLAND_RADIUS * 0.72) / (ISLAND_RADIUS * 0.28)) ** 2;
  return dome + ripple + rim;
}

/** PV field: rows running along z, spaced in x; each row a line of tracker tables. */
export const PV = {
  rows: 7,
  rowX: 46,
  rowGap: 9,
  tables: 13,
  tableZ: -28,
  tableGap: 4.7,
  /** one table: length along the row, width across, post height */
  table: { length: 4.3, width: 2.3, post: 1.8 },
} as const;

/** Centre of every tracker table (x, z). */
export function pvTables(): [number, number][] {
  const out: [number, number][] = [];
  for (let r = 0; r < PV.rows; r++) {
    for (let t = 0; t < PV.tables; t++) out.push([PV.rowX + r * PV.rowGap, PV.tableZ + t * PV.tableGap]);
  }
  return out;
}

/** Trees in a loose ring, away from the field and the turbine (deterministic). */
export function treeSpots(rand: () => number, count = 46): [number, number, number][] {
  const out: [number, number, number][] = [];
  while (out.length < count) {
    const a = rand() * Math.PI * 2;
    const r = 95 + rand() * 50;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const inField = x > PV.rowX - 12 && x < PV.rowX + PV.rows * PV.rowGap + 8 && Math.abs(z) < 40;
    if (inField) continue;
    out.push([x, z, 0.7 + rand() * 0.6]);
  }
  return out;
}
