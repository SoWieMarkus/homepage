import { Vector3 } from "three";

/*
 * The globe of scene 4. Walldorf sits on its top: the data hall stands there
 * (scene origin, floor at y = 0), so rising from the hall means rising above
 * Walldorf. Local frame at Walldorf: east = +x, up = +y, north = −z.
 * Scene units; the Earth is shrunk to EARTH_RADIUS, it only has to look right.
 */

export const EARTH_RADIUS = 60;
const DEG = Math.PI / 180;

export interface Region {
  name: string;
  lat: number;
  lon: number;
}

/** SAP Cloud Infrastructure regions. Approximate locations only: city level. */
export const REGIONS: Region[] = [
  { name: "Walldorf", lat: 49.3, lon: 8.64 },
  { name: "Frankfurt", lat: 50.11, lon: 8.68 },
  { name: "St. Leon-Rot", lat: 49.27, lon: 8.6 },
  { name: "Amsterdam", lat: 52.37, lon: 4.9 },
  { name: "Paris", lat: 48.86, lon: 2.35 },
  { name: "Virginia", lat: 39.04, lon: -77.49 },
  { name: "California", lat: 37.35, lon: -121.95 },
  { name: "Illinois", lat: 41.88, lon: -87.63 },
  { name: "Toronto", lat: 43.65, lon: -79.38 },
  { name: "São Paulo", lat: -23.55, lon: -46.63 },
  { name: "Shanghai", lat: 31.23, lon: 121.47 },
  { name: "Tokyo", lat: 35.68, lon: 139.69 },
  { name: "Osaka", lat: 34.69, lon: 135.5 },
  { name: "Sydney", lat: -33.87, lon: 151.21 },
  { name: "Riyadh", lat: 24.71, lon: 46.68 },
  { name: "Dubai", lat: 25.2, lon: 55.27 },
];

export const WALLDORF = REGIONS[0] as Region;
/** Regions in Germany: they light up first, while the camera is over the country. */
export const GERMAN = new Set(["Walldorf", "Frankfurt", "St. Leon-Rot"]);

/** Unit vector of a lat/lon in an Earth-centred frame (z = north pole). */
function earth(lat: number, lon: number, out: Vector3): Vector3 {
  const la = lat * DEG;
  const lo = lon * DEG;
  return out.set(Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la));
}

const UP = earth(WALLDORF.lat, WALLDORF.lon, new Vector3());
const EAST = new Vector3(-Math.sin(WALLDORF.lon * DEG), Math.cos(WALLDORF.lon * DEG), 0);
const NORTH = new Vector3().crossVectors(UP, EAST);
const e = new Vector3();

/** Direction from the globe's centre to lat/lon, in scene axes (Walldorf = +y). */
export function geoDirection(lat: number, lon: number, out = new Vector3()): Vector3 {
  earth(lat, lon, e);
  return out.set(e.dot(EAST), e.dot(UP), -e.dot(NORTH));
}

/** The globe's centre: right under the hall. */
export const GLOBE_CENTRE = new Vector3(0, -EARTH_RADIUS, 0);
/** The Earth's axis in scene axes (the globe spins about it). */
export const NORTH_AXIS = geoDirection(90, 0);

/** Point `h` above lat/lon, relative to the globe's centre. */
export function geoLocal(lat: number, lon: number, h = 0, out = new Vector3()): Vector3 {
  return geoDirection(lat, lon, out).multiplyScalar(EARTH_RADIUS + h);
}

/** Back from a unit direction (scene axes) to lat/lon in degrees. */
export function toLatLon(d: Vector3): { lat: number; lon: number } {
  // undo the local frame
  e.set(0, 0, 0).addScaledVector(EAST, d.x).addScaledVector(UP, d.y).addScaledVector(NORTH, -d.z);
  return { lat: Math.asin(Math.max(-1, Math.min(1, e.z))) / DEG, lon: Math.atan2(e.y, e.x) / DEG };
}

/** `n` evenly spread unit vectors (Fibonacci sphere). */
export function fibonacciSphere(n: number): Float32Array {
  const out = new Float32Array(n * 3);
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n;
    const r = Math.sqrt(1 - y * y);
    const a = i * golden;
    out[i * 3] = Math.cos(a) * r;
    out[i * 3 + 1] = y;
    out[i * 3 + 2] = Math.sin(a) * r;
  }
  return out;
}

/** Great-circle arc between two regions, lifted off the surface in the middle (local to the centre). */
export function arc(a: Region, b: Region, segments = 48): Vector3[] {
  const from = geoDirection(a.lat, a.lon);
  const to = geoDirection(b.lat, b.lon);
  const angle = from.angleTo(to);
  const lift = 0.04 + 0.22 * (angle / Math.PI);
  const points: Vector3[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    // slerp on the unit sphere
    const s = Math.sin(angle);
    const p =
      s < 1e-6
        ? from.clone()
        : from
            .clone()
            .multiplyScalar(Math.sin((1 - t) * angle) / s)
            .addScaledVector(to, Math.sin(t * angle) / s);
    points.push(p.multiplyScalar(EARTH_RADIUS * (1 + lift * Math.sin(Math.PI * t))));
  }
  return points;
}
