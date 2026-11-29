import { useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  type Group,
  Line,
  LineBasicMaterial,
  LineSegments,
  Points,
  PointsMaterial,
  Vector3,
} from "three";
import { mulberry32 } from "../../lib/random";
import { palette } from "../../palette";
import { RIDER, type V3 } from "./bike";
import { faceMesh, irises } from "./faceMesh";

/*
 * The rider's head: a scanned point cloud for the back of the head and a
 * MediaPipe-style face mesh at the front, turning towards whatever the rider
 * looks at. A gaze ray shows where the eyes point and turns green when it
 * lands on the phone: the one thing the diploma thesis classified.
 */

/** Between the eyes, relative to the head centre (metres, head faces +x). */
const EYE = new Vector3(0.1, 0.026, 0);
const RAY_IDLE = 1.1;
/** How far the head itself tilts; the eyes do the rest. */
const HEAD_PITCH = { down: -0.55, up: 0.3 } as const;

/** Back and top of the head as scanned points (the face mesh covers the front). */
function headPoints(seed = 77): Float32Array {
  const rand = mulberry32(seed);
  const r = RIDER.headRadius;
  const out: number[] = [];
  while (out.length < 900 * 3) {
    const u = rand() * 2 - 1;
    const a = rand() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    const x = s * Math.cos(a);
    if (x > 0.35 && u < 0.6) continue; // the face is the mesh's
    const k = 0.9 + rand() * 0.1;
    out.push(x * r * k * 1.05, u * r * k * 1.15, s * Math.sin(a) * r * k * 0.92);
  }
  return new Float32Array(out);
}

function points(positions: Float32Array, color: string, size: number): Points {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  const p = new Points(
    geometry,
    new PointsMaterial({ color, size, sizeAttenuation: false, transparent: true, depthWrite: false }),
  );
  p.userData.selfFade = true;
  return p;
}

function lines(positions: Float32Array, index: Uint16Array, color: string): LineSegments {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setIndex(new BufferAttribute(index, 1));
  const l = new LineSegments(
    geometry,
    new LineBasicMaterial({ color, transparent: true, depthWrite: false }),
  );
  l.userData.selfFade = true;
  return l;
}

const FACE = faceMesh();

class HeadObjects {
  readonly cloud = points(headPoints(), palette.body, 2.2);
  readonly mesh = lines(FACE.points, FACE.mesh, palette.wire);
  readonly contours = lines(FACE.points, FACE.contours, palette.face);
  readonly landmarks = points(FACE.points, palette.face, 2.4);
  readonly irises = points(new Float32Array(30), palette.success, 3.5);
  readonly ray: Line;

  constructor() {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute([0, 0, 0, 1, 0, 0], 3));
    this.ray = new Line(geometry, new LineBasicMaterial({ color: palette.face, transparent: true }));
    this.ray.frustumCulled = false;
    this.ray.userData.selfFade = true;
  }

  all() {
    return [this.cloud, this.mesh, this.contours, this.landmarks, this.irises, this.ray];
  }

  dispose() {
    for (const o of this.all()) {
      o.geometry.dispose();
      (o.material as PointsMaterial | LineBasicMaterial).dispose();
    }
  }
}

export interface HeadState {
  /** what the rider looks at, in the bike frame (metres) */
  target: V3;
  /** the target is the phone */
  phone: boolean;
  /** 0..1 face mesh and gaze ray */
  detect: number;
  opacity: number;
}

const HEAD = new Vector3(...RIDER.head);
const eye = new Vector3();
const dir = new Vector3();
const goal = new Vector3();
const green = new Color(palette.success);
const neutral = new Color(palette.face);

const setOpacity = (o: Points | Line, v: number) => {
  (o.material as PointsMaterial).opacity = v;
  o.visible = v > 0.01;
};

/** The head, its face mesh and the gaze ray, driven by `state()` every frame. */
export function Head({ state, reducedMotion }: { state: () => HeadState; reducedMotion: () => boolean }) {
  const [h] = useState(() => new HeadObjects());
  useEffect(() => () => h.dispose(), [h]);
  const head = useRef<Group>(null);
  const look = useRef({ yaw: 0, pitch: -0.3 });

  useFrame((_, dt) => {
    const g = head.current;
    if (!g) return;
    const st = state();
    // turn towards the target, a little slower than the eyes would
    goal.set(...st.target).sub(HEAD);
    const yaw = Math.atan2(-goal.z, goal.x);
    const pitch = Math.atan2(goal.y, Math.hypot(goal.x, goal.z));
    const k = reducedMotion() ? 1 : 1 - Math.exp(-dt * 7);
    const c = look.current;
    c.yaw += (yaw - c.yaw) * k;
    c.pitch += (pitch - c.pitch) * k;
    const headPitch = Math.min(HEAD_PITCH.up, Math.max(HEAD_PITCH.down, c.pitch));
    g.rotation.set(0, c.yaw, headPitch, "YZX");

    const iris = h.irises.geometry.getAttribute("position") as Float32BufferAttribute;
    irises(c.pitch - headPitch, iris.array as Float32Array);
    iris.needsUpdate = true;

    // the ray, in the bike frame: from between the eyes along the gaze;
    // once the head has turned, it ends exactly on the target
    g.updateMatrix();
    eye.copy(EYE).applyMatrix4(g.matrix);
    dir.set(Math.cos(c.pitch) * Math.cos(c.yaw), Math.sin(c.pitch), -Math.cos(c.pitch) * Math.sin(c.yaw));
    const onTarget = Math.abs(yaw - c.yaw) + Math.abs(pitch - c.pitch) < 0.08;
    // only the phone is close enough to end on; elsewhere the ray just shows the direction
    const end = onTarget && st.phone ? goal.set(...st.target) : goal.copy(eye).addScaledVector(dir, RAY_IDLE);
    const ray = h.ray.geometry.getAttribute("position") as Float32BufferAttribute;
    ray.setXYZ(0, eye.x, eye.y, eye.z);
    ray.setXYZ(1, end.x, end.y, end.z);
    ray.needsUpdate = true;
    const hit = onTarget && st.phone;
    (h.ray.material as LineBasicMaterial).color.copy(hit ? green : neutral);

    const detect = st.opacity * st.detect;
    setOpacity(h.cloud, st.opacity);
    setOpacity(h.mesh, detect * 0.35);
    setOpacity(h.contours, detect * 0.9);
    setOpacity(h.landmarks, detect * 0.85);
    setOpacity(h.irises, detect);
    setOpacity(h.ray, detect * (hit ? 1 : 0.45));
  });

  return (
    <>
      <group ref={head} position={RIDER.head as unknown as [number, number, number]}>
        <primitive object={h.cloud} />
        <primitive object={h.mesh} />
        <primitive object={h.contours} />
        <primitive object={h.landmarks} />
        <primitive object={h.irises} />
      </group>
      <primitive object={h.ray} />
    </>
  );
}
