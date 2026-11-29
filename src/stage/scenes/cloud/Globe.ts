import {
  AdditiveBlending,
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  Points,
  PointsMaterial,
  SphereGeometry,
  Vector3,
} from "three";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import land from "world-atlas/land-110m.json";
import { AMBIENT } from "../../ambient";
import {
  arc,
  EARTH_RADIUS,
  fibonacciSphere,
  GERMAN,
  geoLocal,
  GLOBE_CENTRE,
  NORTH_AXIS,
  REGIONS,
  toLatLon,
  WALLDORF,
} from "./geo";
import { GERMANY } from "./germany";

/*
 * The Earth as dots: land sampled from Natural Earth (world-atlas), Germany
 * filled in brighter, a glowing marker per region and arcs from Walldorf to
 * all the others with light running along them. Everything sits in one group
 * at the globe's centre, which turns about the Earth's axis.
 */

type Ring = readonly (readonly [number, number])[];

/** Paint polygons into an equirectangular mask and return a lookup "is lat/lon inside?". */
function mask(polygons: Ring[][], width = 1440): (lat: number, lon: number) => boolean {
  const height = width / 2;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return () => false;
  ctx.fillStyle = "#fff";
  for (const polygon of polygons) {
    ctx.beginPath();
    for (const ring of polygon) {
      ring.forEach(([lon, lat], i) => {
        const x = ((lon + 180) / 360) * width;
        const y = ((90 - lat) / 180) * height;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.closePath();
    }
    ctx.fill("evenodd");
  }
  const data = ctx.getImageData(0, 0, width, height).data;
  return (lat, lon) => {
    const x = Math.min(width - 1, Math.max(0, Math.floor(((lon + 180) / 360) * width)));
    const y = Math.min(height - 1, Math.max(0, Math.floor(((90 - lat) / 180) * height)));
    return (data[(y * width + x) * 4 + 3] ?? 0) > 127;
  };
}

function landPolygons(): Ring[][] {
  const topo = land as unknown as Topology<{ land: GeometryCollection }>;
  const out: Ring[][] = [];
  for (const f of feature(topo, topo.objects.land).features) {
    const g = f.geometry;
    const polygons = g.type === "MultiPolygon" ? g.coordinates : g.type === "Polygon" ? [g.coordinates] : [];
    for (const p of polygons) out.push(p as unknown as Ring[]);
  }
  return out;
}

function points(positions: number[], color: string, size: number, additive = false): Points {
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(positions, 3));
  const p = new Points(
    g,
    new PointsMaterial({
      color,
      size,
      sizeAttenuation: false,
      transparent: true,
      depthWrite: false,
      blending: additive ? AdditiveBlending : undefined,
    }),
  );
  p.userData.selfFade = true;
  return p;
}

/** Dots on the land, and denser ones filling Germany. */
function landDots(): { world: Points; germany: Points } {
  const isLand = mask(landPolygons());
  const isGermany = mask([GERMANY as unknown as Ring[]], 4096);
  const dirs = fibonacciSphere(70000);
  const world: number[] = [];
  const d = new Vector3();
  for (let i = 0; i < dirs.length / 3; i++) {
    d.fromArray(dirs, i * 3);
    const { lat, lon } = toLatLon(d);
    if (isLand(lat, lon) && !isGermany(lat, lon))
      world.push(d.x * EARTH_RADIUS, d.y * EARTH_RADIUS, d.z * EARTH_RADIUS);
  }
  // Germany: a fine lat/lon grid inside its outline
  const de: number[] = [];
  const p = new Vector3();
  for (let lat = 47.2; lat <= 55.1; lat += 0.12) {
    for (let lon = 5.8; lon <= 15.1; lon += 0.18) {
      if (!isGermany(lat, lon)) continue;
      geoLocal(lat, lon, 0.05, p);
      de.push(p.x, p.y, p.z);
    }
  }
  return { world: points(world, "#5d8fd6", 1.8), germany: points(de, AMBIENT.cloud.accent, 2) };
}

function outline(): LineSegments {
  const out: number[] = [];
  const p = new Vector3();
  for (const ring of GERMANY) {
    for (let i = 0; i + 1 < ring.length; i++) {
      for (const [lon, lat] of [ring[i]!, ring[i + 1]!]) {
        geoLocal(lat, lon, 0.08, p);
        out.push(p.x, p.y, p.z);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(out, 3));
  const l = new LineSegments(g, new LineBasicMaterial({ color: AMBIENT.cloud.accent, transparent: true }));
  l.userData.selfFade = true;
  return l;
}

const OTHERS = REGIONS.filter((r) => !GERMAN.has(r.name));
const markerPositions = (rs: typeof REGIONS) => rs.flatMap((r) => geoLocal(r.lat, r.lon, 0.3).toArray());
const setOpacity = (o: Points | LineSegments | Mesh, v: number) => {
  (o.material as PointsMaterial).opacity = v;
  o.visible = v > 0.01;
};

export class Globe {
  readonly group = new Group();
  private readonly ocean: Mesh;
  private readonly world: Points;
  private readonly germany: Points;
  private readonly border: LineSegments;
  private readonly markersDE: Points;
  private readonly markers: Points;
  private readonly arcs: LineSegments;
  private readonly runners: Points;
  private readonly arcPoints: Vector3[][];

  constructor() {
    this.group.position.copy(GLOBE_CENTRE);
    this.group.userData.noSample = true;

    this.ocean = new Mesh(
      new SphereGeometry(EARTH_RADIUS * 0.985, 96, 64),
      new MeshBasicMaterial({ color: "#0b0f2c", transparent: true }),
    );
    this.ocean.userData.selfFade = true;
    // the ocean first, everything on the globe after it (it never covers the dots)
    this.ocean.renderOrder = -1;
    const dots = landDots();
    this.world = dots.world;
    this.germany = dots.germany;
    this.border = outline();

    this.markersDE = points(markerPositions(REGIONS.filter((r) => GERMAN.has(r.name))), "#ffffff", 7, true);
    this.markers = points(markerPositions(OTHERS), AMBIENT.cloud.accent, 8, true);

    this.arcPoints = OTHERS.map((r) => arc(WALLDORF, r));
    const seg: number[] = [];
    for (const pts of this.arcPoints) {
      for (let i = 0; i + 1 < pts.length; i++) seg.push(...pts[i]!.toArray(), ...pts[i + 1]!.toArray());
    }
    const ag = new BufferGeometry();
    ag.setAttribute("position", new Float32BufferAttribute(seg, 3));
    this.arcs = new LineSegments(
      ag,
      new LineBasicMaterial({
        color: "#7fd8ff",
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.arcs.userData.selfFade = true;
    this.runners = points(
      Array.from({ length: OTHERS.length * 3 }, () => 0),
      "#ffffff",
      4,
      true,
    );

    for (const o of [
      this.world,
      this.germany,
      this.border,
      this.markersDE,
      this.markers,
      this.arcs,
      this.runners,
    ]) {
      o.renderOrder = 1;
    }
    this.group.add(
      this.ocean,
      this.world,
      this.germany,
      this.border,
      this.markersDE,
      this.markers,
      this.arcs,
      this.runners,
    );
  }

  /**
   * `globe`: the Earth fades in; `germany`: the country and its regions light
   * up; `world`: the other regions and the arcs; `spin`: turn about the axis.
   */
  update(time: number, spin: number, opacity: number, globe: number, germany: number, world: number) {
    this.group.quaternion.setFromAxisAngle(NORTH_AXIS, spin);
    this.group.visible = opacity * globe > 0.01;
    const g = opacity * globe;
    setOpacity(this.ocean, g * 0.92);
    setOpacity(this.world, g * 0.85);
    setOpacity(this.germany, g * (0.35 + 0.65 * germany));
    setOpacity(this.border, g * germany);
    setOpacity(this.markersDE, g * germany);
    setOpacity(this.markers, g * world);
    setOpacity(this.arcs, g * world * 0.55);
    setOpacity(this.runners, g * world);

    // a light runs along every arc, staggered
    const pos = this.runners.geometry.getAttribute("position") as Float32BufferAttribute;
    this.arcPoints.forEach((pts, i) => {
      const t = (time * 0.35 + i * 0.137) % 1;
      const k = Math.min(pts.length - 1, Math.floor(t * (pts.length - 1)));
      const p = pts[k]!;
      pos.setXYZ(i, p.x, p.y, p.z);
    });
    pos.needsUpdate = true;
  }

  /** `n` of the land dots in world space, as the globe stands now (for the point morph). */
  surface(n: number, rand: () => number): Float32Array {
    this.group.updateWorldMatrix(true, false);
    const pos = this.world.geometry.getAttribute("position") as Float32BufferAttribute;
    const out = new Float32Array(n * 3);
    const v = new Vector3();
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(pos, Math.floor(rand() * pos.count)).applyMatrix4(this.group.matrixWorld);
      v.toArray(out, i * 3);
    }
    return out;
  }

  dispose() {
    this.group.traverse((o) => {
      const m = o as Mesh;
      m.geometry?.dispose();
      (m.material as MeshBasicMaterial | undefined)?.dispose();
    });
  }
}

/** Walldorf's spot on the globe (relative to its centre, before spinning). */
export const WALLDORF_LOCAL = geoLocal(WALLDORF.lat, WALLDORF.lon, 0.3);
