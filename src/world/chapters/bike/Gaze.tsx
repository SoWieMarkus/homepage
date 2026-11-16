import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Box3,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  type Group,
  Line,
  LineBasicMaterial,
  Matrix4,
  Points,
  PointsMaterial,
  Quaternion,
  Ray,
  Vector3,
} from "three";
import { storyNow } from "../../../story/store";
import { Label } from "../../annotations/Label";
import { palette } from "../../palette";
import { PHONE } from "../phone/PhoneChapter";
import { mulberry32 } from "../wind/geo";
import { phoneBody } from "./refs";
import { BIKE, collapseProgress, labPresence, RIDER, riderPresence, signalDistance, T } from "./rig";
import { SIGNAL_HEAD } from "./TrafficSignal";

/** Eye point relative to the head centre (metres, head faces +x). */
const EYE = new Vector3(0.09, 0.02, 0);
const RAY_LENGTH = 1.1;
/** How far the head itself tilts (radians); the eyes do the rest, nobody breaks their neck for a phone. */
const HEAD_PITCH = { down: -0.6, up: 0.35 } as const;
const EYE_PITCH = { down: -0.7, up: 0.3 } as const;
/** Head pitch that looks straight at the mounted phone. */
const PITCH_PHONE = Math.atan2(BIKE.phoneMount[1] - RIDER.head[1], BIKE.phoneMount[0] - RIDER.head[0]);
const PITCH_ROAD = -0.35;

/** Hit volume around the phone: generous, like the tolerance of a gaze model. */
const PHONE_BOX = new Box3(
  new Vector3(-PHONE.width * 0.9, -PHONE.height * 0.8, -0.5),
  new Vector3(PHONE.width * 0.9, PHONE.height * 0.8, 0.5),
);

/** A landmark at latitude/longitude on the face sphere (front = +x), written into `out` at `i`. */
function faceAt(lat: number, lon: number, out: Float32Array, i: number) {
  const r = RIDER.headRadius * 1.04;
  out[i * 3] = r * Math.cos(lat) * Math.cos(lon);
  out[i * 3 + 1] = r * Math.sin(lat);
  out[i * 3 + 2] = r * Math.cos(lat) * Math.sin(lon);
}

const EYE_LAT = 0.12;
const EYE_LON = 0.36;

/** Face landmarks as a face mesh model would track them: eye outlines and the lips. */
function landmarks(): Float32Array {
  const pts: [number, number][] = [];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      pts.push([EYE_LAT + 0.055 * Math.sin(a), s * EYE_LON + 0.13 * Math.cos(a)]);
    }
  }
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    // a little wider at the corners, fuller below
    pts.push([-0.42 + (Math.sin(a) > 0 ? 0.045 : 0.065) * Math.sin(a), 0.24 * Math.cos(a)]);
  }
  const out = new Float32Array(pts.length * 3);
  pts.forEach(([lat, lon], i) => faceAt(lat, lon, out, i));
  return out;
}

/** Pupils follow where the eyes look (relative to the head). */
function placePupils(pupils: Points, eyePitch: number, eyeYaw: number, opacity: number) {
  (pupils.material as PointsMaterial).opacity = opacity;
  const pos = pupils.geometry.getAttribute("position") as Float32BufferAttribute;
  const arr = pos.array as Float32Array;
  [-1, 1].forEach((s, i) => faceAt(EYE_LAT + eyePitch * 0.07, s * EYE_LON - eyeYaw * 0.1, arr, i));
  pos.needsUpdate = true;
}

function createPupils(): Points {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(new Float32Array(6), 3));
  const points = new Points(
    geometry,
    new PointsMaterial({
      color: palette.accent,
      size: 7,
      sizeAttenuation: false,
      transparent: true,
      depthWrite: false,
    }),
  );
  points.raycast = () => {};
  return points;
}

/** Split a gaze into a comfortable head tilt and the rest done by the eyes. */
export function splitGaze(pitch: number): { head: number; eyes: number } {
  const head = Math.min(HEAD_PITCH.up, Math.max(HEAD_PITCH.down, pitch));
  return { head, eyes: Math.min(EYE_PITCH.up, Math.max(EYE_PITCH.down, pitch - head)) };
}

/** The head as a scanned point cloud: a slightly long sphere with a neck stub. */
function headPoints(seed = 77): Float32Array {
  const rand = mulberry32(seed);
  const r = RIDER.headRadius;
  const out: number[] = [];
  for (let i = 0; i < 900; i++) {
    const u = rand() * 2 - 1;
    const a = rand() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    const k = 0.9 + rand() * 0.1;
    out.push(s * Math.cos(a) * r * k * 1.05, u * r * k * 1.15, s * Math.sin(a) * r * k * 0.92);
  }
  return new Float32Array(out);
}

const tmpRay = new Ray();
const tmpMatrix = new Matrix4();
const tmpQ = new Quaternion();
const hitPoint = new Vector3();
const green = new Color(palette.success);
const orange = new Color(palette.accent);
const body = new Color(palette.body);
const wire = new Color(palette.wire);

/** Gaze ray from the eye along the eyes' pitch: shortened at the phone, green when it hits. */
function updateRay(ray: Line, length: number, hit: boolean, opacity: number, eyes: number) {
  const pos = ray.geometry.getAttribute("position") as Float32BufferAttribute;
  pos.setXYZ(0, EYE.x, EYE.y, EYE.z);
  pos.setXYZ(1, EYE.x + Math.cos(eyes) * length, EYE.y + Math.sin(eyes) * length, EYE.z);
  pos.needsUpdate = true;
  const mat = ray.material as LineBasicMaterial;
  mat.color.copy(hit ? green : orange);
  mat.opacity = opacity;
  ray.visible = opacity > 0.01;
}

function createRay(): Line {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute([0, 0, 0, RAY_LENGTH, 0, 0], 3));
  const line = new Line(geometry, new LineBasicMaterial({ color: palette.accent, transparent: true }));
  line.raycast = () => {};
  return line;
}

function createHead() {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(headPoints(), 3));
  const material = new PointsMaterial({
    color: palette.body,
    size: 2.2,
    sizeAttenuation: false,
    transparent: true,
    depthWrite: false,
  });
  const points = new Points(geometry, material);
  points.raycast = () => {};
  return points;
}

/** Head cloud: body-coloured while riding, a faint wire-blue sketch around the landmarks in the twin. */
function updateHead(head: Points, collapse: number, presence: number) {
  const m = head.material as PointsMaterial;
  m.color.lerpColors(body, wire, collapse);
  m.opacity = presence * (1 - 0.75 * collapse);
  head.scale.setScalar(1 - 0.3 * collapse);
}

interface Look {
  yaw: number;
  pitch: number;
  /** the gaze found the phone in the twin and stays there */
  locked: boolean;
}

/** Where the head wants to look at progress p and time t (seconds). */
function lookTarget(p: number, t: number, reducedMotion: boolean, out: Look) {
  if (p < T.phoneView[1] + 0.02) {
    // reading the phone
    out.yaw = 0;
    out.pitch = PITCH_PHONE;
  } else if (p < T.look[0]) {
    // looking up the street to the light ahead
    const dx = Math.max(1, signalDistance(p) - RIDER.head[0]);
    out.pitch = Math.atan2(SIGNAL_HEAD.y - RIDER.head[1], dx);
    out.yaw = -Math.atan2(SIGNAL_HEAD.z, dx);
  } else if (p < T.lab[0]) {
    // riding: eyes on the road, a glance at the phone every few seconds
    const glance = !reducedMotion && t % 6 > 4.6;
    out.yaw = 0;
    out.pitch = glance ? PITCH_PHONE : PITCH_ROAD;
  } else {
    // the twin: the gaze searches until it finds the phone
    out.yaw = reducedMotion ? 0 : Math.sin(t * 0.9) * 0.55 + Math.sin(t * 2.3) * 0.12;
    out.pitch = reducedMotion ? PITCH_PHONE : PITCH_ROAD - 0.35 + Math.sin(t * 0.6) * 0.55;
  }
}

/** Ray from the eye against the phone; returns the ray length (head-local metres) or null. */
function gazeHit(head: Group, eyes: number): number | null {
  const phone = phoneBody.current;
  if (!phone) return null;
  head.updateWorldMatrix(true, false);
  tmpRay.origin.copy(EYE).applyMatrix4(head.matrixWorld);
  tmpRay.direction.set(Math.cos(eyes), Math.sin(eyes), 0).applyQuaternion(head.getWorldQuaternion(tmpQ));
  tmpMatrix.copy(phone.matrixWorld).invert();
  const hitAt = tmpRay.clone().applyMatrix4(tmpMatrix).intersectBox(PHONE_BOX, hitPoint);
  if (!hitAt) return null;
  hitAt.applyMatrix4(phone.matrixWorld);
  // world distance back to head-local metres
  return Math.min(RAY_LENGTH, hitAt.distanceTo(tmpRay.origin) / head.getWorldScale(new Vector3()).x);
}

const lab = () => labPresence(storyNow().progress);
const labLabel = () => ({ value: 0.85 + 0.15 * lab(), exiting: false });

/**
 * The rider's head: a point cloud that looks where the story needs it to (the
 * phone, the light ahead, the road). In the twin it shows face landmarks and
 * a gaze ray that searches until it hits the phone, then stays on it.
 */
export function GazeHead() {
  const head = useRef<Group>(null);
  const look = useRef<Look>({ yaw: 0, pitch: PITCH_PHONE, locked: false });
  const goalRef = useRef<Look>({ yaw: 0, pitch: PITCH_PHONE, locked: false });
  const [looking, setLooking] = useState(false);
  const lookingRef = useRef(false);

  const [ray] = useState(createRay);
  const [cloud] = useState(createHead);
  const [pupils] = useState(createPupils);
  useEffect(
    () => () => {
      ray.geometry.dispose();
      (ray.material as LineBasicMaterial).dispose();
      cloud.geometry.dispose();
      (cloud.material as PointsMaterial).dispose();
      pupils.geometry.dispose();
      (pupils.material as PointsMaterial).dispose();
    },
    [ray, cloud, pupils],
  );
  const points = useMemo(() => landmarks(), []);

  useFrame(({ clock, camera }) => {
    const h = head.current;
    if (!h) return;
    const { progress: p, reducedMotion } = storyNow();
    const presence = lab();
    const c = look.current;
    const goal = goalRef.current;
    if (presence < 0.05) c.locked = false;

    if (c.locked) {
      goal.yaw = 0;
      goal.pitch = PITCH_PHONE;
    } else {
      lookTarget(p, reducedMotion ? 0 : clock.elapsedTime, reducedMotion, goal);
    }
    const k = reducedMotion ? 1 : 0.08;
    c.yaw += (goal.yaw - c.yaw) * k;
    c.pitch += (goal.pitch - c.pitch) * k;
    const gaze = splitGaze(c.pitch);
    h.rotation.set(0, c.yaw, gaze.head, "YZX");
    placePupils(pupils, gaze.eyes, 0, presence);

    // hide the head while the camera looks through its eyes
    h.visible = camera.position.distanceTo(h.getWorldPosition(hitPoint)) > 2.2 && riderPresence(p) > 0.01;
    updateHead(cloud, collapseProgress(p), riderPresence(p));

    const length = presence > 0 ? gazeHit(h, gaze.eyes) : null;
    const hit = length !== null;
    if (hit && presence > 0.5) c.locked = true;
    updateRay(ray, length ?? RAY_LENGTH, hit, presence, gaze.eyes);

    if (hit !== lookingRef.current) {
      lookingRef.current = hit;
      setLooking(hit);
    }
  });

  const at = RIDER.head;
  return (
    <>
      <group ref={head} position={RIDER.head as unknown as [number, number, number]}>
        <primitive object={cloud} />
        <points>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[points, 3]} />
          </bufferGeometry>
          <LandmarkMaterial opacity={lab} />
        </points>
        <primitive object={pupils} />
        <primitive object={ray} />
      </group>
      <Label position={[at[0], at[1] + 0.3, at[2]]} reveal={labLabel}>
        {looking ? "GAZE → PHONE · LOOKING ✓" : "GAZE → SEARCHING …"}
      </Label>
    </>
  );
}

function LandmarkMaterial({ opacity }: { opacity: () => number }) {
  const ref = useRef<PointsMaterial>(null);
  useFrame(() => {
    if (ref.current) ref.current.opacity = opacity();
  });
  return (
    <pointsMaterial
      ref={ref}
      color={palette.accent}
      size={4}
      sizeAttenuation={false}
      transparent
      opacity={0}
      depthWrite={false}
    />
  );
}
