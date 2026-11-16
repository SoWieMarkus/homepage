import { useFrame } from "@react-three/fiber";
import { useState } from "react";
import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Line,
  LineBasicMaterial,
  Points,
  PointsMaterial,
  type Vector3,
} from "three";
import { smoothstep } from "../../../story/progress";
import { storyNow } from "../../../story/store";
import { palette } from "../../palette";
import { arcPoints, regionLinks, REGIONS, T } from "./earth";

/*
 * The finale: arcs between the regions draw themselves one after another,
 * and small packets travel along them, back and forth.
 */

const SEGMENTS = 64;
const PACKETS_PER_LINK = 2;

interface Arc {
  line: Line;
  points: Vector3[];
  /** when this arc starts drawing, as a fraction of the links window */
  delay: number;
  speed: number;
}

interface LinkScene {
  group: Group;
  arcs: Arc[];
  packets: Points;
}

function createLinks(): LinkScene {
  const group = new Group();
  const links = regionLinks();
  const arcs = links.map(([a, b], i): Arc => {
    const points = arcPoints(REGIONS[a]!, REGIONS[b]!, SEGMENTS);
    const geometry = new BufferGeometry().setFromPoints(points);
    geometry.setDrawRange(0, 0);
    const line = new Line(
      geometry,
      new LineBasicMaterial({ color: palette.accent, transparent: true, opacity: 0.55, depthWrite: false }),
    );
    line.raycast = () => {};
    group.add(line);
    return { line, points, delay: (i / links.length) * 0.6, speed: 0.12 + ((i * 37) % 10) / 60 };
  });

  const packetGeometry = new BufferGeometry();
  packetGeometry.setAttribute(
    "position",
    new Float32BufferAttribute(new Float32Array(arcs.length * PACKETS_PER_LINK * 3), 3),
  );
  const packets = new Points(
    packetGeometry,
    new PointsMaterial({
      color: palette.ink,
      size: 4,
      sizeAttenuation: false,
      transparent: true,
      depthWrite: false,
    }),
  );
  packets.raycast = () => {};
  group.add(packets);
  return { group, arcs, packets };
}

/** Point at fraction t along an arc (linear between its samples). */
function along(points: Vector3[], t: number, out: Float32Array, offset: number) {
  const f = Math.min(0.999999, Math.max(0, t)) * (points.length - 1);
  const i = Math.floor(f);
  const a = points[i]!;
  const b = points[i + 1] ?? a;
  const k = f - i;
  out[offset] = a.x + (b.x - a.x) * k;
  out[offset + 1] = a.y + (b.y - a.y) * k;
  out[offset + 2] = a.z + (b.z - a.z) * k;
}

function animate(scene: LinkScene, p: number, time: number) {
  const window = smoothstep(T.links[0], T.links[1], p);
  scene.group.visible = window > 0;
  if (!scene.group.visible) return;

  const pos = scene.packets.geometry.getAttribute("position") as Float32BufferAttribute;
  const arr = pos.array as Float32Array;
  scene.arcs.forEach((arc, i) => {
    // each arc draws from its start region to its end region
    const drawn = Math.min(1, Math.max(0, (window - arc.delay) / 0.4));
    arc.line.geometry.setDrawRange(0, Math.ceil(drawn * (SEGMENTS + 1)));
    for (let k = 0; k < PACKETS_PER_LINK; k++) {
      const phase = (time * arc.speed + k / PACKETS_PER_LINK + i * 0.13) % 1;
      // only travel on the part of the arc that is already drawn
      const t = drawn < 1 ? phase * drawn : k % 2 === 0 ? phase : 1 - phase;
      along(arc.points, t, arr, (i * PACKETS_PER_LINK + k) * 3);
    }
  });
  pos.needsUpdate = true;
  (scene.packets.material as PointsMaterial).opacity = window;
}

/** Arcs and packets between all regions. Lives in land space. */
export function Links() {
  const [scene] = useState(createLinks);
  useFrame(({ clock }) => {
    const { progress, reducedMotion } = storyNow();
    // with reduced motion the packets stay put along their arcs
    animate(scene, progress, reducedMotion ? 0 : clock.elapsedTime);
  });
  return <primitive object={scene.group} />;
}
