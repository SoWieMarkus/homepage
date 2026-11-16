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
import { geoPoint, GLOBE_CENTRE, globePresence, REGIONS, WALLDORF } from "./earth";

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

/** One dot per region and a ring of smaller dots for its availability zones. */
function markers() {
  const regions: number[] = [];
  const azs: number[] = [];
  const p = new Vector3();
  for (const r of REGIONS) {
    geoPoint(r.lat, r.lon, 120, p);
    regions.push(p.x, p.y, p.z);
    for (let i = 0; i < r.azs; i++) {
      const a = (i / r.azs) * Math.PI * 2;
      geoPoint(
        r.lat + Math.sin(a) * 1.4,
        r.lon + (Math.cos(a) * 1.4) / Math.cos((r.lat * Math.PI) / 180),
        120,
        p,
      );
      azs.push(p.x, p.y, p.z);
    }
  }
  return { regions: segments(regions), azs: segments(azs) };
}

const regionLabel = () => ({ value: 0.85 + 0.15 * globePresence(storyNow().progress), exiting: false });
const tuple = (v: Vector3): [number, number, number] => [v.x, v.y, v.z];

/**
 * Coastlines, a graticule and the cloud regions on the land sphere. They fade
 * in with altitude, so they never cut through the city or the wind farm.
 */
export function Globe() {
  const geo = useMemo(() => ({ coast: coastlines(), grid: graticule(), ...markers() }), []);
  const lineMats = useRef<LineBasicMaterial[]>([]);
  const pointMats = useRef<PointsMaterial[]>([]);
  const walldorf = useMemo(() => tuple(geoPoint(WALLDORF.lat, WALLDORF.lon, 400)), []);
  const top = useMemo(() => tuple(geoPoint(22, -42, 4000)), []);

  useFrame(({ camera }) => {
    const altitude = camera.position.distanceTo(GLOBE_CENTRE) / M - RADIUS;
    const far = smoothstep(9000, 40000, altitude);
    const presence = globePresence(storyNow().progress);
    setOpacity(lineMats.current, far * 0.85);
    setOpacity(pointMats.current, Math.max(far, presence) * presence);
  });

  const lineMat = (el: LineBasicMaterial | null) => {
    if (el && !lineMats.current.includes(el)) lineMats.current.push(el);
  };
  const pointMat = (el: PointsMaterial | null) => {
    if (el && !pointMats.current.includes(el)) pointMats.current.push(el);
  };

  return (
    <group>
      <lineSegments geometry={geo.grid}>
        <lineBasicMaterial ref={lineMat} color={palette.grid} transparent opacity={0} depthWrite={false} />
      </lineSegments>
      <lineSegments geometry={geo.coast}>
        <lineBasicMaterial ref={lineMat} color={palette.wire} transparent opacity={0} depthWrite={false} />
      </lineSegments>
      <points geometry={geo.azs}>
        <pointsMaterial
          ref={pointMat}
          color={palette.wire}
          size={4}
          sizeAttenuation={false}
          transparent
          opacity={0}
        />
      </points>
      <points geometry={geo.regions}>
        <pointsMaterial
          ref={pointMat}
          color={palette.accent}
          size={9}
          sizeAttenuation={false}
          transparent
          opacity={0}
        />
      </points>
      <Label position={walldorf} reveal={regionLabel}>
        WALLDORF · 3 AZ
      </Label>
      <Label position={top} reveal={regionLabel}>
        16 REGIONS · 2–3 AVAILABILITY ZONES EACH
      </Label>
    </group>
  );
}
