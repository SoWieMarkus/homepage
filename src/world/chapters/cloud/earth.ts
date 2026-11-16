import { Quaternion, Vector3 } from "three";
import { M, phase } from "../bike/rig";
import { landPoint, landUpright, RADIUS, worldAt } from "../wind/geo";
import { BIKE_REST } from "../bike/rig";

/*
 * Chapter 4: the land sphere from chapter 3 *is* the globe. Hamburg sits on
 * its top (the land origin), with north = −z and east = +x, so any latitude/
 * longitude maps onto it. Real distances are scaled down to the 40 km sphere,
 * which is why coastlines only fade in once the camera is far out.
 */

const DEG = Math.PI / 180;
export const HAMBURG = { lat: 53.55, lon: 9.99 } as const;

/** Unit vector of a lat/lon in an Earth-centred frame (z = north pole). */
function earth(lat: number, lon: number, out = new Vector3()) {
  const la = lat * DEG;
  const lo = lon * DEG;
  return out.set(Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la));
}

// local frame at Hamburg: east, up, north
const H_UP = earth(HAMBURG.lat, HAMBURG.lon);
const H_EAST = new Vector3(-Math.sin(HAMBURG.lon * DEG), Math.cos(HAMBURG.lon * DEG), 0);
const H_NORTH = new Vector3().crossVectors(H_UP, H_EAST);

/** Direction from the sphere centre to lat/lon, in land space (Hamburg = +y). */
export function geoDirection(lat: number, lon: number, out = new Vector3()): Vector3 {
  const e = earth(lat, lon);
  return out.set(e.dot(H_EAST), e.dot(H_UP), -e.dot(H_NORTH));
}

/** Land coordinates (x, z: arc length in metres from Hamburg) of a lat/lon. */
export function geoToLand(lat: number, lon: number): [number, number] {
  const d = geoDirection(lat, lon);
  const phi = Math.acos(Math.min(1, Math.max(-1, d.y)));
  const s = Math.sin(phi);
  if (s < 1e-12) return [0, 0];
  return [(RADIUS * phi * d.x) / s, (RADIUS * phi * d.z) / s];
}

/** Point h metres above lat/lon, in land space. */
export function geoPoint(lat: number, lon: number, h = 0, out = new Vector3()): Vector3 {
  geoDirection(lat, lon, out).multiplyScalar(RADIUS + h);
  out.y -= RADIUS;
  return out;
}

/** Centre of the globe in world space. */
export const GLOBE_CENTRE = new Vector3(0, -RADIUS * M, 0).add(BIKE_REST);

// --- regions ------------------------------------------------------------------

export interface Region {
  name: string;
  lat: number;
  lon: number;
  azs: number;
}

/** Approximate locations only: city-level, per country. */
export const REGIONS: Region[] = [
  { name: "Walldorf", lat: 49.3, lon: 8.64, azs: 3 },
  { name: "Frankfurt", lat: 50.11, lon: 8.68, azs: 3 },
  { name: "Berlin", lat: 52.52, lon: 13.4, azs: 2 },
  { name: "Amsterdam", lat: 52.37, lon: 4.9, azs: 3 },
  { name: "Paris", lat: 48.86, lon: 2.35, azs: 2 },
  { name: "Virginia", lat: 39.04, lon: -77.49, azs: 3 },
  { name: "California", lat: 37.35, lon: -121.95, azs: 3 },
  { name: "Illinois", lat: 41.88, lon: -87.63, azs: 2 },
  { name: "Toronto", lat: 43.65, lon: -79.38, azs: 2 },
  { name: "São Paulo", lat: -23.55, lon: -46.63, azs: 2 },
  { name: "Shanghai", lat: 31.23, lon: 121.47, azs: 2 },
  { name: "Tokyo", lat: 35.68, lon: 139.69, azs: 3 },
  { name: "Osaka", lat: 34.69, lon: 135.5, azs: 2 },
  { name: "Sydney", lat: -33.87, lon: 151.21, azs: 3 },
  { name: "Riyadh", lat: 24.71, lon: 46.68, azs: 2 },
  { name: "Dubai", lat: 25.2, lon: 55.27, azs: 2 },
];

export const WALLDORF = REGIONS[0] as Region;

// --- the data hall at Walldorf -------------------------------------------------------

const [WX, WZ] = geoToLand(WALLDORF.lat, WALLDORF.lon);
/** Land coordinates of the data hall. */
export const HALL_LAND = { x: WX, z: WZ } as const;
const HALL_POS = landPoint(WX, WZ);
const HALL_ROT = landUpright(WX, WZ);
const tmp = new Vector3();

/** Hall-local point (metres; floor at y = 0) in land space. */
export function hallPoint(x: number, y: number, z: number, out = new Vector3()): Vector3 {
  return out.set(x, y, z).applyQuaternion(HALL_ROT).add(HALL_POS);
}

/** Hall-local point in world space. */
export function hallWorld(x: number, y: number, z: number, out = new Vector3()): Vector3 {
  return hallPoint(x, y, z, out).multiplyScalar(M).add(BIKE_REST);
}

export const hallPlacement = () => ({
  position: HALL_POS.clone(),
  quaternion: HALL_ROT.clone() as Quaternion,
});

/** Point above Walldorf, h metres high, offset (dx, dz) in land metres. */
export const aboveHall = (dx: number, h: number, dz: number) => worldAt(WX + dx, WZ + dz, h, tmp).clone();

// --- timing ---------------------------------------------------------------------

/**
 * Progress windows for chapter 4 (spans 3..4): fly from the wind farm to the
 * data hall at Walldorf, play with Cortex, then pull out to the globe with
 * all regions linked up as the finale (and the backdrop of the CV).
 */
export const T = {
  /** the hall and the Cortex console */
  hall: [3.22, 3.3],
  /** leaving the hall */
  leave: [3.56, 3.62],
  /** regions and labels appear as the camera reaches orbit */
  globe: [3.66, 3.78],
  /** arcs draw themselves between the regions */
  links: [3.74, 3.94],
} as const;

/** 0..1 presence of the globe annotations (markers, labels). */
export const globePresence = (p: number) => phase(T.globe, p);

/** 0..1 presence of the hall interaction. */
export const hallPresence = (p: number) => phase(T.hall, p) * (1 - phase(T.leave, p));

// --- links between regions ------------------------------------------------------------

/**
 * Which regions get an arc: every region to its two nearest neighbours, plus
 * long-haul links from Walldorf to each continent.
 */
const linkKey = (a: number, b: number) => (a < b ? `${a}:${b}` : `${b}:${a}`);

export function regionLinks(): [number, number][] {
  const dirs = REGIONS.map((r) => geoDirection(r.lat, r.lon));
  const links = new Map<string, [number, number]>();
  dirs.forEach((d, i) => {
    const nearest = dirs
      .map((o, j) => ({ j, angle: d.angleTo(o) }))
      .filter((x) => x.j !== i)
      .toSorted((a, b) => a.angle - b.angle)
      .slice(0, 2);
    for (const { j } of nearest) links.set(linkKey(i, j), [Math.min(i, j), Math.max(i, j)]);
  });
  for (const name of ["Virginia", "São Paulo", "Tokyo", "Sydney", "Dubai", "California"]) {
    const j = REGIONS.findIndex((r) => r.name === name);
    if (j > 0) links.set(linkKey(0, j), [0, j]);
  }
  return [...links.values()];
}

/**
 * Points of a great-circle arc between two regions, bowed outwards: the
 * longer the link, the higher the arc (land space, metres).
 */
export function arcPoints(a: Region, b: Region, segments = 64): Vector3[] {
  const da = geoDirection(a.lat, a.lon);
  const db = geoDirection(b.lat, b.lon);
  const angle = da.angleTo(db);
  const lift = RADIUS * angle * 0.22;
  const out: Vector3[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    // slerp between the two directions
    const s = Math.sin(angle);
    const wa = s < 1e-9 ? 1 - t : Math.sin((1 - t) * angle) / s;
    const wb = s < 1e-9 ? t : Math.sin(t * angle) / s;
    const dir = da.clone().multiplyScalar(wa).addScaledVector(db, wb).normalize();
    const p = dir.multiplyScalar(RADIUS + 200 + lift * Math.sin(Math.PI * t));
    p.y -= RADIUS;
    out.push(p);
  }
  return out;
}
