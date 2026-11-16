import { Euler, Quaternion, Vector3 } from "three";
import { smoothstep } from "../../../story/progress";
import type { ScanState } from "../../scan/scanMaterial";

/*
 * Chapter 2 is choreographed around the phone from chapter 1:
 * it spins, a cyclist rolls in underneath, the phone lands on the handlebar,
 * we look through the rider's eyes, pull back, and the scene turns into its
 * digital twin until only the phone (at 0,0,0) and the rider's face are left.
 *
 * The phone is modelled at 1 scene unit ≈ 142 mm, so the bike (built in
 * metres) is scaled by M to match.
 */

/** Scene units per metre. */
export const M = 1 / 0.142;

/** Story progress windows (chapter 2 spans 1..2). */
export const T = {
  spin: [0.78, 0.97],
  rollIn: [0.8, 1.04],
  land: [0.99, 1.07],
  /** rider's point of view */
  pov: [1.1, 1.36],
  convert: [1.56, 1.7],
  /** bike, body and road fade, leaving face + phone */
  lab: [1.7, 1.82],
  exit: [1.92, 2.06],
} as const satisfies Record<string, readonly [number, number]>;

export const phase = (window: readonly [number, number], p: number) => smoothstep(window[0], window[1], p);

// --- bike frame, in metres, forward = +x, ground at y = 0 ------------------

export const BIKE = {
  wheelRadius: 0.34,
  rearHub: [-0.52, 0.34, 0],
  frontHub: [0.56, 0.34, 0],
  bottomBracket: [-0.05, 0.3, 0],
  seatTop: [-0.22, 0.88, 0],
  headTop: [0.4, 0.92, 0],
  headBottom: [0.46, 0.7, 0],
  stemTop: [0.4, 1.0, 0],
  gripHalfWidth: 0.3,
  /** where the phone's centre sits on its mount */
  phoneMount: [0.41, 1.12, 0],
} as const;

export const RIDER = {
  hip: [-0.2, 0.98, 0],
  shoulder: [0.12, 1.42, 0],
  head: [0.16, 1.6, 0],
  headRadius: 0.11,
  /** between the eyes, in front of the head centre */
  eye: [0.25, 1.62, 0],
} as const;

/** The phone's resting place, in world space: just above chapter 1's origin. */
export const PHONE_REST = new Vector3(0, 0.25, 0);

/** Phone orientation on the mount: display facing the rider, tilted back 30°. */
export const MOUNT_ROTATION = new Euler(0, -Math.PI / 2, -Math.PI / 6, "ZYX");

/** Bike position (world) once parked under the phone. */
export const BIKE_REST = PHONE_REST.clone().sub(new Vector3(...BIKE.phoneMount).multiplyScalar(M));

/** How far left the bike starts before rolling in (world units). */
const ROLL_DISTANCE = 34;

/** Bike position at progress p; it rolls in from the left. */
export function bikePosition(p: number, out = new Vector3()): Vector3 {
  const t = phase(T.rollIn, p);
  return out.copy(BIKE_REST).setX(BIKE_REST.x - ROLL_DISTANCE * (1 - t));
}

/** Distance the bike has rolled (world units), for spinning the wheels. */
export function rolled(p: number): number {
  return ROLL_DISTANCE * phase(T.rollIn, p);
}

const identity = new Quaternion();
const mounted = new Quaternion().setFromEuler(MOUNT_ROTATION);
const spinAxis = new Vector3(0, 1, 0);
const spinQ = new Quaternion();

/**
 * Phone pose at progress p: facing the camera in chapter 1, then one full
 * spin while it turns towards its mount, hovering until the bike arrives,
 * then landing.
 */
export function phonePose(p: number, position = new Vector3(), rotation = new Quaternion()) {
  const spin = phase(T.spin, p);
  const land = phase(T.land, p);
  const hover = 0.9 * (1 - land);
  position.copy(PHONE_REST).setY(PHONE_REST.y * spin + hover * spin);
  rotation.slerpQuaternions(identity, mounted, spin);
  // an extra full turn around the vertical axis while spinning
  spinQ.setFromAxisAngle(spinAxis, Math.PI * 2 * spin);
  rotation.premultiply(spinQ);
  return { position, rotation };
}

// --- twin states -------------------------------------------------------------

/** Scan sweeps from the front of the bike to the back. */
export const SCAN_DIRECTION: [number, number, number] = [-1, 0, 0];

/** Bike, body and road: solid → wireframe twin → gone. */
export function sceneState(p: number): ScanState {
  const convert = phase(T.convert, p);
  const fade = phase(T.lab, p);
  return { sign: -1, solid: convert, wire: 0, wireOpacity: (0.3 + 0.6 * convert) * (1 - fade) };
}

/** Phone and face: solid → wireframe twin, stay for the lab, leave at the end. */
export function focusState(p: number): ScanState {
  const convert = phase(T.convert, p);
  const exit = phase(T.exit, p);
  return { sign: -1, solid: convert, wire: 0, wireOpacity: (0.35 + 0.6 * convert) * (1 - exit) };
}

/** 0..1 how present the gaze lab (landmarks, ray, labels) is. */
export const labPresence = (p: number) => phase(T.lab, p) * (1 - phase(T.exit, p));

/** World position of a point given in bike metres, with the bike parked. */
export const bikeToWorld = (local: readonly [number, number, number]) =>
  new Vector3(...local).multiplyScalar(M).add(BIKE_REST);
