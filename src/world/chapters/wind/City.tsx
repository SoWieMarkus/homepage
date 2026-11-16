import { useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import { BufferGeometry, Float32BufferAttribute, type Group, type Points, Vector3 } from "three";
import { smoothstep } from "../../../story/progress";
import { storyNow } from "../../../story/store";
import { Label } from "../../annotations/Label";
import { palette } from "../../palette";
import { M, phase } from "../bike/rig";
import { GLOBE_CENTRE } from "../cloud/earth";
import { cloudMaterial, streamMaterial } from "./cloudMaterial";
import {
  CENTRE,
  cityNames,
  landPoint,
  RADIUS,
  revealRadius,
  type PointSet,
  allGreen,
  riderOnRoute,
  T,
  streetCloud,
} from "./geo";
import { createStream, morphProgress, settleProgress } from "./morph";

const names = () => ({ value: 0.85 + 0.15 * cityNames(storyNow().progress), exiting: false });
const routePresence = (p: number) =>
  phase([T.greenWave[0] - 0.03, T.greenWave[0]], p) * (1 - phase([T.allGreen[1], T.allGreen[1] + 0.03], p));
const route = () => ({ value: 0.85 + 0.15 * routePresence(storyNow().progress), exiting: false });
const noRaycast = () => {};

function geometry(
  positions: Float32Array,
  extra: Record<string, [Float32Array, number]> = {},
): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(positions, 3));
  for (const [name, [data, size]] of Object.entries(extra))
    g.setAttribute(name, new Float32BufferAttribute(data, size));
  return g;
}

const streets = (set: PointSet) => geometry(set.position, { aAlong: [set.along, 1], aRoute: [set.route, 1] });

const tuple = (x: number, z: number, h: number): [number, number, number] => {
  const p = landPoint(x, z, h);
  return [p.x, p.y, p.z];
};

/** Route points sorted by distance along the route: (distance, x, z) triples. */
function routeTrack(set: PointSet): Float32Array {
  const rows: [number, number, number][] = [];
  for (let i = 0; i < set.route.length; i++) {
    const d = set.route[i]!;
    if (d >= 0) rows.push([d, set.position[i * 3]!, set.position[i * 3 + 1]!]);
  }
  rows.sort((a, b) => a[0] - b[0]);
  return new Float32Array(rows.flat());
}

/** Land (x, z) of the route point closest to distance d. */
function trackAt(track: Float32Array, d: number, out: Vector3): Vector3 {
  let lo = 0;
  let hi = track.length / 3 - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (track[mid * 3]! < d) lo = mid + 1;
    else hi = mid;
  }
  return out.set(track[lo * 3 + 1] ?? 0, 0, track[lo * 3 + 2] ?? 0);
}

const youAt = new Vector3();

/** Keep the YOU label above the cyclist's dot. */
function placeYou(group: Group, track: Float32Array, p: number) {
  trackAt(track, riderOnRoute(p), youAt);
  landPoint(youAt.x, youAt.z, 40, group.position);
}

function createCloud() {
  const city = streetCloud();
  const stream = createStream(city);
  return {
    major: streets(city.major),
    minor: streets(city.minor),
    stream: geometry(stream.position, {
      aTarget: [stream.target, 3],
      aDest: [stream.dest, 3],
      aRoute: [stream.route, 1],
    }),
    materials: [
      cloudMaterial({ color: palette.wire, size: 2.2, opacity: 0.85, pulse: { spacing: 320, speed: 45 } }),
      cloudMaterial({ color: palette.wire, size: 1.6, opacity: 0.45, pulse: { spacing: 180, speed: 18 } }),
    ] as const,
    streamMaterial: streamMaterial(palette.wire, 2.4, 0.9),
    track: routeTrack(city.major),
  };
}
type Cloud = ReturnType<typeof createCloud>;

function disposeCloud(cloud: Cloud) {
  for (const g of [cloud.major, cloud.minor, cloud.stream]) g.dispose();
  for (const m of [...cloud.materials, cloud.streamMaterial]) m.dispose();
}

function updateCloud(cloud: Cloud, progress: number, time: number, pixelRatio: number) {
  const reveal = revealRadius(progress);
  const morph = morphProgress(progress);
  const rider = riderOnRoute(progress);
  const green = allGreen(progress);
  for (const m of cloud.materials) {
    const u = m.uniforms;
    // nothing to draw before the city appears or once all of it has flown off
    m.visible = reveal > 0 && morph < 1;
    u.uReveal!.value = reveal;
    u.uRider!.value = rider;
    u.uAllGreen!.value = green;
    u.uFront!.value = Math.max(60, reveal * 0.08);
    u.uTime!.value = time;
    u.uMorph!.value = morph;
    u.uPixelRatio!.value = pixelRatio;
  }
  const u = cloud.streamMaterial.uniforms;
  u.uMorph!.value = morph;
  u.uSettle!.value = settleProgress(progress);
  u.uTime!.value = time;
  u.uPixelRatio!.value = pixelRatio;
  return morph > 0 && u.uSettle!.value < 1;
}

/**
 * Hamburg as a point cloud on the curved land: ring roads, arterials and local
 * streets. Nothing of it is there
 * during the ride; once the camera leaves the cyclist the city scans in,
 * spreading outward from their street, with light running along the roads.
 * The signals along their route turn green one after another, then the whole
 * city flows green. Then Hamburg peels away, from the side facing the wind
 * farm first: every point lifts off and flies along the curve of the land to
 * become the turbines.
 */
export function City() {
  const [cloud] = useState(createCloud);
  useEffect(() => () => disposeCloud(cloud), [cloud]);

  const map = useRef<Group>(null);
  const stream = useRef<Points>(null);
  const you = useRef<Group>(null);
  const flow = useRef(0);
  useFrame(({ camera, gl }, dt) => {
    if (!map.current) return;
    // from orbit the streets would only be a smudge on the globe: hide them
    const altitude = camera.position.distanceTo(GLOBE_CENTRE) / M - RADIUS;
    map.current.visible = smoothstep(8000, 20000, altitude) < 1;
    if (!map.current.visible) return;

    const { progress, reducedMotion } = storyNow();
    if (!reducedMotion) flow.current += dt;
    const flying = updateCloud(cloud, progress, flow.current, gl.getPixelRatio());
    if (you.current) placeYou(you.current, cloud.track, progress);
    if (stream.current) stream.current.visible = flying;
  });

  const [major, minor] = cloud.materials;
  return (
    <group>
      {/* the ground: the whole land sphere, which becomes the globe in chapter 4 */}
      <mesh position={[0, -RADIUS, 0]}>
        <sphereGeometry args={[RADIUS, 256, 192]} />
        <meshStandardMaterial color={palette.background} roughness={1} />
      </mesh>
      <group ref={map}>
        <points geometry={cloud.minor} material={minor} frustumCulled={false} raycast={noRaycast} />
        <points geometry={cloud.major} material={major} frustumCulled={false} raycast={noRaycast} />
        <points
          ref={stream}
          geometry={cloud.stream}
          material={cloud.streamMaterial}
          frustumCulled={false}
          raycast={noRaycast}
          visible={false}
        />
      </group>

      <group ref={you}>
        <Label position={[0, 0, 0]} reveal={route}>
          YOU
        </Label>
      </group>
      <Label position={tuple(450, -950, 80)} reveal={route}>
        PRIOBIKE · SIGNALS TURN GREEN AS YOU ARRIVE
      </Label>
      <Label position={tuple(CENTRE.x, CENTRE.z, 220)} reveal={names}>
        HAMBURG · 53.55° N 9.99° E
      </Label>
    </group>
  );
}
