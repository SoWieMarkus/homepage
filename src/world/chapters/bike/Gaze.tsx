import { type ThreeEvent, useFrame } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import {
  Box3,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  type Group,
  Line,
  LineBasicMaterial,
  Matrix4,
  type PointsMaterial,
  Quaternion,
  Ray,
  Vector3,
} from "three";
import { storyNow } from "../../../story/store";
import { Label } from "../../annotations/Label";
import { palette } from "../../palette";
import { Twin } from "../../scan/Twin";
import { Head } from "./parts";
import { bikeFrame, phoneBody } from "./refs";
import { focusState, labPresence, RIDER, SCAN_DIRECTION } from "./rig";
import { PHONE } from "../phone/PhoneChapter";

/** Eye point relative to the head centre (metres, head faces +x). */
const EYE = new Vector3(0.09, 0.02, 0);
/** Head pitch that looks straight at the mounted phone. */
const PITCH_PHONE = -1.26;
const PITCH_ROAD = -0.35;
const RAY_LENGTH = 1.1;

/** Hit volume around the phone: generous, like the tolerance of a gaze model. */
const PHONE_BOX = new Box3(
  new Vector3(-PHONE.width * 0.9, -PHONE.height * 0.8, -0.5),
  new Vector3(PHONE.width * 0.9, PHONE.height * 0.8, 0.5),
);

/** Face landmarks on the front of the head, in the spirit of a face mesh model. */
function landmarks(): Float32Array {
  const r = RIDER.headRadius * 1.02;
  const pts: [number, number][] = [];
  for (let i = 0; i <= 10; i++) pts.push([-0.62 + 0.05 * Math.sin((i / 10) * Math.PI), -1 + (i * 2) / 10]); // jaw
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) pts.push([0.32, s * (0.18 + i * 0.13)]); // brows
    for (let i = 0; i < 4; i++)
      pts.push([0.13 + (i % 2 ? 0.05 : -0.05) * (i > 1 ? -1 : 1), s * (0.22 + i * 0.09)]); // eyes
  }
  for (let i = 0; i < 4; i++) pts.push([0.2 - i * 0.12, 0]); // nose bridge
  for (let i = 0; i < 6; i++) pts.push([-0.36 - Math.sin((i / 5) * Math.PI) * 0.06, -0.28 + i * 0.112]); // mouth
  const out = new Float32Array(pts.length * 3);
  pts.forEach(([lat, lon], i) => {
    out[i * 3] = r * Math.cos(lat) * Math.cos(lon);
    out[i * 3 + 1] = r * Math.sin(lat);
    out[i * 3 + 2] = r * Math.cos(lat) * Math.sin(lon);
  });
  return out;
}

const tmpRay = new Ray();
const tmpMatrix = new Matrix4();
const tmpQ = new Quaternion();
const hitPoint = new Vector3();
const green = new Color(palette.success);
const orange = new Color(palette.accent);

/** Gaze ray from the eye: shortened at the phone, green when it hits. */
function updateRay(ray: Line, length: number, hit: boolean, opacity: number) {
  const pos = ray.geometry.getAttribute("position") as Float32BufferAttribute;
  pos.setXYZ(0, EYE.x, EYE.y, EYE.z);
  pos.setXYZ(1, EYE.x + length, EYE.y, EYE.z);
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
  line.userData.scanSkip = true;
  return line;
}

const presence = () => labPresence(storyNow().progress);
const labLabel = () => ({ value: 0.85 + 0.15 * presence(), exiting: false });
const headState = () => focusState(storyNow().progress);

/**
 * The rider's head with its gaze: landmarks, a gaze ray from between the
 * eyes, and a hit test against the phone. In the lab you can drag the face.
 */
export function GazeHead() {
  const head = useRef<Group>(null);
  const control = useRef<HeadControl>({ yaw: 0, pitch: PITCH_ROAD, until: 0, dragging: false });
  const [looking, setLooking] = useState(false);
  const lookingRef = useRef(false);

  const [ray] = useState(createRay);
  const points = useMemo(() => landmarks(), []);

  useFrame(({ clock, camera }) => {
    const h = head.current;
    if (!h) return;
    const { progress: p, reducedMotion } = storyNow();
    // with reduced motion the head holds still (looking at the phone in the lab)
    const t = reducedMotion ? 0 : clock.elapsedTime;
    const now = performance.now() / 1000;
    const lab = labPresence(p);
    const c = control.current;

    // idle behaviour unless the visitor is steering
    if (!c.dragging && now > c.until) {
      if (lab > 0.5) {
        // nod between road and phone so the ray keeps finding the phone
        c.pitch = reducedMotion ? PITCH_PHONE : (PITCH_PHONE + PITCH_ROAD) / 2 + Math.sin(t * 0.7) * 0.55;
        c.yaw *= 0.9;
      } else {
        // riding: eyes on the road, a glance at the phone every few seconds
        const glance = t % 6 > 4.6 ? 1 : 0;
        c.pitch += ((glance ? PITCH_PHONE : PITCH_ROAD) - c.pitch) * 0.08;
        c.yaw *= 0.9;
      }
    }
    h.rotation.set(0, c.yaw, c.pitch, "YZX");

    // hide the head while the camera looks through its eyes
    const headWorld = h.getWorldPosition(hitPoint);
    h.visible = camera.position.distanceTo(headWorld) > 1.2;

    // gaze ray in world space against the phone's box
    const phone = phoneBody.current;
    let hit = false;
    let length = RAY_LENGTH;
    if (phone && lab > 0) {
      h.updateWorldMatrix(true, false);
      tmpRay.origin.copy(EYE).applyMatrix4(h.matrixWorld);
      tmpRay.direction.set(1, 0, 0).applyQuaternion(h.getWorldQuaternion(tmpQ));
      tmpMatrix.copy(phone.matrixWorld).invert();
      const local = tmpRay.clone().applyMatrix4(tmpMatrix);
      const hitAt = local.intersectBox(PHONE_BOX, hitPoint);
      if (hitAt) {
        hit = true;
        hitAt.applyMatrix4(phone.matrixWorld);
        // convert world distance back to head-local metres
        length = Math.min(RAY_LENGTH, hitAt.distanceTo(tmpRay.origin) / h.getWorldScale(new Vector3()).x);
      }
    }
    updateRay(ray, length, hit, lab);

    if (hit !== lookingRef.current) {
      lookingRef.current = hit;
      setLooking(hit);
    }
  });

  // dragging is tracked on window so it keeps working when the pointer
  // leaves the head; deltas come from client coordinates
  const onDown = (e: ThreeEvent<PointerEvent>) => {
    if (presence() < 0.6) return;
    e.stopPropagation();
    startDrag(control.current, e.nativeEvent);
    setCursor(e, "grabbing");
  };
  const onMove = (e: ThreeEvent<PointerEvent>) => {
    if (control.current.dragging) return;
    setCursor(e, presence() < 0.6 ? "" : "grab");
  };

  const at = RIDER.head;

  return (
    <>
      <group ref={head} position={RIDER.head as unknown as [number, number, number]}>
        <Twin
          state={headState}
          direction={SCAN_DIRECTION}
          extentFrom={bikeFrame}
          showPlane={false}
          edgeAngle={8}
        >
          <Head />
        </Twin>
        <points userData={{ scanSkip: true }}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[points, 3]} />
          </bufferGeometry>
          <LandmarkMaterial opacity={presence} />
        </points>
        <primitive object={ray} />
        {/* generous invisible grab handle */}
        <mesh
          userData={{ scanSkip: true }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerLeave={(e) => !control.current.dragging && setCursor(e, "")}
        >
          <sphereGeometry args={[RIDER.headRadius * 2.2, 12, 8]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>
      <Label position={[at[0], at[1] + 0.3, at[2]]} reveal={labLabel}>
        {looking ? "GAZE → PHONE · LOOKING ✓" : "GAZE → ROAD · NOT LOOKING"}
      </Label>
      <Label position={[at[0], at[1] - 0.26, at[2]]} reveal={labLabel}>
        DRAG THE FACE ↻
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

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

interface HeadControl {
  yaw: number;
  pitch: number;
  /** idle animation resumes after this time (seconds, performance clock) */
  until: number;
  dragging: boolean;
}

/** Turn the head with the pointer until it is released anywhere. */
function startDrag(c: HeadControl, down: PointerEvent) {
  c.dragging = true;
  let x = down.clientX;
  let y = down.clientY;
  const move = (e: PointerEvent) => {
    c.yaw = clamp(c.yaw - (e.clientX - x) * 0.004, -0.9, 0.9);
    c.pitch = clamp(c.pitch - (e.clientY - y) * 0.004, -1.6, 0.4);
    x = e.clientX;
    y = e.clientY;
  };
  const up = () => {
    c.dragging = false;
    c.until = performance.now() / 1000 + 8;
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
  };
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
}

function setCursor(e: ThreeEvent<PointerEvent>, cursor: string) {
  const el = e.nativeEvent.target;
  if (el instanceof HTMLElement) el.style.cursor = cursor;
}
