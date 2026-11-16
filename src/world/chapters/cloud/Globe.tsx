import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  BufferGeometry,
  Float32BufferAttribute,
  type LineBasicMaterial,
  type PointsMaterial,
  Vector3,
} from "three";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import land from "world-atlas/land-110m.json";
import { smoothstep } from "../../../story/progress";
import { storyNow } from "../../../story/store";
import { Label } from "../../annotations/Label";
import { setOpacity } from "../../mutate";
import { palette } from "../../palette";
import { M } from "../bike/rig";
import { RADIUS } from "../wind/geo";
import { GERMAN_REGIONS, geoPoint, germanyPresence, GLOBE_CENTRE, globePresence, REGIONS } from "./earth";
import { GERMANY } from "./germany";

/** Lines float this high above the surface (m). */
const LINE_H = 60;

function segments(points: number[]): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(points, 3));
  return g;
}

/** Natural Earth 1:110m coastlines, as line segments on the land sphere. */
function coastlines(): BufferGeometry {
  const topo = land as unknown as Topology<{ land: GeometryCollection }>;
  const fc = feature(topo, topo.objects.land);
  const out: number[] = [];
  const p = new Vector3();
  const push = (lon: number, lat: number) => {
    geoPoint(lat, lon, LINE_H, p);
    out.push(p.x, p.y, p.z);
  };
  for (const f of fc.features) {
    const g = f.geometry;
    const polygons = g.type === "MultiPolygon" ? g.coordinates : g.type === "Polygon" ? [g.coordinates] : [];
    for (const polygon of polygons) {
      for (const ring of polygon) {
        for (let i = 0; i + 1 < ring.length; i++) {
          const a = ring[i]!;
          const b = ring[i + 1]!;
          push(a[0]!, a[1]!);
          push(b[0]!, b[1]!);
        }
      }
    }
  }
  return segments(out);
}

/** Latitude/longitude lines every 15°. */
function graticule(): BufferGeometry {
  const out: number[] = [];
  const p = new Vector3();
  const seg = (lat0: number, lon0: number, lat1: number, lon1: number) => {
    geoPoint(lat0, lon0, LINE_H, p);
    out.push(p.x, p.y, p.z);
    geoPoint(lat1, lon1, LINE_H, p);
    out.push(p.x, p.y, p.z);
  };
  for (let lat = -75; lat <= 75; lat += 15)
    for (let lon = -180; lon < 180; lon += 3) seg(lat, lon, lat, lon + 3);
  for (let lon = -180; lon < 180; lon += 15)
    for (let lat = -84; lat < 84; lat += 3) seg(lat, lon, lat + 3, lon);
  return segments(out);
}

/** Germany's outline as line segments, a little above the coastlines. */
function germanyOutline(): BufferGeometry {
  const out: number[] = [];
  const p = new Vector3();
  for (const ring of GERMANY) {
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i]!;
      const b = ring[(i + 1) % ring.length]!;
      geoPoint(a[1], a[0], LINE_H + 20, p);
      out.push(p.x, p.y, p.z);
      geoPoint(b[1], b[0], LINE_H + 20, p);
      out.push(p.x, p.y, p.z);
    }
  }
  return segments(out);
}

/** One dot per region and a ring of smaller dots for its availability zones. */
function markers(german: boolean) {
  const regions: number[] = [];
  const azs: number[] = [];
  const p = new Vector3();
  for (const r of REGIONS) {
    if (GERMAN_REGIONS.has(r.name) !== german) continue;
    geoPoint(r.lat, r.lon, 120, p);
    regions.push(p.x, p.y, p.z);
    for (let i = 0; i < r.azs; i++) {
      const a = (i / r.azs) * Math.PI * 2;
      // German regions sit close together: a tighter ring of zones
      const spread = german ? 0.12 : 1.4;
      geoPoint(
        r.lat + Math.sin(a) * spread,
        r.lon + (Math.cos(a) * spread) / Math.cos((r.lat * Math.PI) / 180),
        120,
        p,
      );
      azs.push(p.x, p.y, p.z);
    }
  }
  return { regions: segments(regions), azs: segments(azs) };
}

const reveal = (presence: (p: number) => number) => () => ({
  value: 0.85 + 0.15 * presence(storyNow().progress),
  exiting: false,
});
const regionLabel = reveal(globePresence);
// the German labels make room once the whole world is in view (their dots stay)
const germanLabel = reveal((p) => germanyPresence(p) * (1 - globePresence(p)));
const tuple = (v: Vector3): [number, number, number] => [v.x, v.y, v.z];

interface GlobeMaterials {
  lines: LineBasicMaterial[];
  germany: LineBasicMaterial | null;
  german: PointsMaterial[];
  world: PointsMaterial[];
}

function fadeGlobe(m: GlobeMaterials, far: number, germany: number, globe: number) {
  setOpacity(m.lines, far * 0.85);
  // the outline gives way to the globe's own coastlines
  if (m.germany) m.germany.opacity = germany * (1 - globe);
  setOpacity(m.german, germany);
  setOpacity(m.world, Math.max(far, globe) * globe);
}

/**
 * Coastlines, a graticule, Germany and the cloud regions on the land sphere.
 * Rising out of the hall, Germany's outline and its three regions come
 * first; the rest of the world fades in with altitude.
 */
export function Globe() {
  const geo = useMemo(
    () => ({
      coast: coastlines(),
      grid: graticule(),
      germany: germanyOutline(),
      german: markers(true),
      world: markers(false),
    }),
    [],
  );
  const mats = useRef<GlobeMaterials>({ lines: [], germany: null, german: [], world: [] });
  const top = useMemo(() => tuple(geoPoint(22, -42, 4000)), []);
  const country = useMemo(() => tuple(geoPoint(54.6, 9.2, 900)), []);
  const germanSites = useMemo(
    () =>
      REGIONS.filter((r) => GERMAN_REGIONS.has(r.name)).map((r) => ({
        name: r.name,
        azs: r.azs,
        // St. Leon-Rot is Walldorf's neighbour: its label sits a little further south
        at: tuple(
          r.name === "St. Leon-Rot" ? geoPoint(r.lat - 0.5, r.lon + 0.1, 400) : geoPoint(r.lat, r.lon, 400),
        ),
      })),
    [],
  );

  useFrame(({ camera }) => {
    const altitude = camera.position.distanceTo(GLOBE_CENTRE) / M - RADIUS;
    const p = storyNow().progress;
    fadeGlobe(mats.current, smoothstep(9000, 40000, altitude), germanyPresence(p), globePresence(p));
  });

  const collect =
    (list: keyof Omit<GlobeMaterials, "germany">) => (el: LineBasicMaterial | PointsMaterial | null) => {
      const arr = mats.current[list] as (LineBasicMaterial | PointsMaterial)[];
      if (el && !arr.includes(el)) arr.push(el);
    };

  return (
    <group>
      <lineSegments geometry={geo.grid}>
        <lineBasicMaterial
          ref={collect("lines")}
          color={palette.grid}
          transparent
          opacity={0}
          depthWrite={false}
        />
      </lineSegments>
      <lineSegments geometry={geo.coast}>
        <lineBasicMaterial
          ref={collect("lines")}
          color={palette.wire}
          transparent
          opacity={0}
          depthWrite={false}
        />
      </lineSegments>
      <lineSegments geometry={geo.germany}>
        <lineBasicMaterial
          ref={(el) => {
            mats.current.germany = el;
          }}
          color={palette.accent}
          transparent
          opacity={0}
          depthWrite={false}
        />
      </lineSegments>
      {(["german", "world"] as const).map((group) => (
        <group key={group}>
          <points geometry={geo[group].azs}>
            <pointsMaterial
              ref={collect(group)}
              color={palette.wire}
              size={4}
              sizeAttenuation={false}
              transparent
              opacity={0}
            />
          </points>
          <points geometry={geo[group].regions}>
            <pointsMaterial
              ref={collect(group)}
              color={palette.accent}
              size={9}
              sizeAttenuation={false}
              transparent
              opacity={0}
            />
          </points>
        </group>
      ))}
      <Label position={country} reveal={germanLabel}>
        GERMANY · 3 REGIONS
      </Label>
      {germanSites.map((r) => (
        <Label key={r.name} position={r.at} reveal={germanLabel}>
          {`${r.name.toUpperCase()} · ${r.azs} AZ`}
        </Label>
      ))}
      <Label position={top} reveal={regionLabel}>
        16 REGIONS · 2–3 AVAILABILITY ZONES EACH
      </Label>
    </group>
  );
}
