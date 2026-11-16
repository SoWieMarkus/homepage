import { Euler, Quaternion, Vector3 } from "three";
import { smoothstep } from "../../../story/progress";
import type { ScanState } from "../../scan/scanMaterial";

/*
 * Chapter 2 is choreographed around the phone from chapter 1: it spins, a
 * cyclist on a road bike rolls in underneath, the phone lands on the
 * handlebar. We look at the phone over the rider's shoulder, then up the
 * street to a red light that comes closer and turns green, look around
 * through the rider's eyes, watch them pedal, and then the scene becomes its
 * digital twin: the bike a wireframe, the rider a stick figure with face
 * landmarks whose gaze searches until it finds the phone.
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
  /** over the shoulder, the phone in the middle of the picture */
  phoneView: [1.08, 1.16],
  /** the red light ahead comes closer (and passes overhead) */
  signal: [1.12, 1.44],
  /** through the rider's eyes, free to look around a little */
  look: [1.35, 1.5],
  /** bike → wireframe twin, road fades */
  convert: [1.62, 1.7],
  /** rider: point cloud → stick figure */
  collapse: [1.68, 1.77],
  /** face landmarks and gaze */
  lab: [1.74, 1.8],
  exit: [1.92, 2.06],
} as const satisfies Record<string, readonly [number, number]>;

/** Progress at which the light ahead turns red + amber, then green. */
export const SIGNAL_SWITCH = { amber: 1.27, green: 1.29 } as const;

export const phase = (window: readonly [number, number], p: number) => smoothstep(window[0], window[1], p);

// --- road bike, in metres, forward = +x, right = +z, ground at y = 0 ----------

export const BIKE = {
  wheelRadius: 0.34,
  rearHub: [-0.5, 0.34, 0],
  frontHub: [0.52, 0.34, 0],
  bottomBracket: [-0.02, 0.27, 0],
  crankLength: 0.17,
  /** gear: wheel turns per crank turn */
  gear: 2.6,
  seatTop: [-0.17, 0.8, 0],
  saddle: [-0.24, 0.965, 0],
  headTop: [0.37, 0.87, 0],
  headBottom: [0.42, 0.68, 0],
  stemTop: [0.45, 0.97, 0],
  /** drop bar: tops half-width, hoods reach forward, drops below */
  bar: { halfWidth: 0.21, hoods: 0.53, drop: 0.13 },
  /** where the phone's centre sits on its mount */
  phoneMount: [0.41, 1.12, 0],
} as const;

/** Rider posture on the hoods (metres, bike frame). Legs follow the cranks. */
export const RIDER = {
  hip: [-0.21, 1.02, 0],
  hipHalfWidth: 0.1,
  shoulder: [0.17, 1.36, 0],
  shoulderHalfWidth: 0.19,
  head: [0.27, 1.5, 0],
  headRadius: 0.105,
  /** between the eyes, in front of the head centre */
  eye: [0.36, 1.52, 0],
  hand: [0.53, 1.0, 0.2],
  upperArm: 0.3,
  forearm: 0.29,
  thigh: 0.44,
  shin: 0.44,
  /** ankle above and behind the pedal axle */
  ankle: [-0.02, 0.07],
  foot: 0.13,
} as const;

/** Crank angle (radians, about +z) for a distance ridden in metres. */
export const crankAngle = (metres: number) => -metres / BIKE.wheelRadius / BIKE.gear;

/** The light ahead: how far in front of the bike it stands (m) at progress p. */
export const signalDistance = (p: number) => 40 - 47 * phase(T.signal, p);

export type SignalState = "red" | "redAmber" | "green";
export const signalState = (p: number): SignalState =>
  p < SIGNAL_SWITCH.amber ? "red" : p < SIGNAL_SWITCH.green ? "redAmber" : "green";

/** 0..1 how much the visitor may look around (first person). */
export const lookPresence = (p: number) =>
  phase([T.look[0], T.look[0] + 0.03], p) * (1 - phase([T.look[1] - 0.03, T.look[1]], p));

/** The phone's resting place, in world space: just above chapter 1's origin. */
export const PHONE_REST = new Vector3(0, 0.25, 0);

/** How far the mounted phone leans back from upright (radians): flat enough to read on the bar. */
export const MOUNT_TILT = (50 * Math.PI) / 180;
/** Phone orientation on the mount: display facing the rider, leaning back by MOUNT_TILT. */
export const MOUNT_ROTATION = new Euler(0, -Math.PI / 2, -MOUNT_TILT, "ZYX");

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

/** Bike: solid → wireframe twin, stays under the stick figure, leaves at the end. */
export function sceneState(p: number): ScanState {
  const convert = phase(T.convert, p);
  const exit = phase(T.exit, p);
  return { sign: -1, solid: convert, wire: 0, wireOpacity: (0.3 + 0.45 * convert) * (1 - exit) };
}

/** Phone: solid → wireframe twin, stays for the gaze, leaves at the end. */
export function focusState(p: number): ScanState {
  const convert = phase(T.convert, p);
  const exit = phase(T.exit, p);
  return { sign: -1, solid: convert, wire: 0, wireOpacity: (0.35 + 0.6 * convert) * (1 - exit) };
}

/** 0..1 how far the rider's point cloud has collapsed onto its stick figure. */
export const collapseProgress = (p: number) => phase(T.collapse, p);

/** 0..1 how present the rider is (they leave with the twin at the end). */
export const riderPresence = (p: number) => 1 - phase(T.exit, p);

/** 0..1 how present the gaze (landmarks, ray, label) is. */
export const labPresence = (p: number) => phase(T.lab, p) * (1 - phase(T.exit, p));

/** World position of a point given in bike metres, with the bike parked. */
export const bikeToWorld = (local: readonly [number, number, number]) =>
  new Vector3(...local).multiplyScalar(M).add(BIKE_REST);
