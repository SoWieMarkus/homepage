import { Euler, type Object3D, Quaternion, Vector3 } from "three";

/*
 * The bike scene is built in metres: forward = +x, right = +z, ground at y = 0.
 * The phone from scene 1 lives in the same space at its real size, so it
 * can fly onto the handlebar mount.
 */

export type V3 = readonly [number, number, number];

/** Road bike geometry (metres, bike frame). */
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
  phoneMount: [0.43, 1.07, 0],
} as const satisfies Record<string, unknown>;

/** Rider posture on the hoods (metres, bike frame). Legs follow the cranks. */
export const RIDER = {
  hip: [-0.21, 1.02, 0],
  hipHalfWidth: 0.1,
  shoulder: [0.17, 1.36, 0],
  shoulderHalfWidth: 0.19,
  head: [0.27, 1.5, 0],
  headRadius: 0.105,
  hand: [0.53, 1.0, 0.2],
  upperArm: 0.3,
  forearm: 0.29,
  thigh: 0.44,
  shin: 0.44,
  /** ankle above and behind the pedal axle */
  ankle: [-0.02, 0.07],
  foot: 0.13,
} as const;

/** A traffic light, relative to its mast (x = 0): a post at the kerb, the head on top facing the rider (−x). */
export const SIGNAL = { x: 0, z: 1.25, height: 2.1 } as const;
/** Lamp centres from the top (red, amber, green), metres above ground. */
export const SIGNAL_LAMPS = [2.62, 2.4, 2.18] as const;
export const SIGNAL_HEAD: V3 = [SIGNAL.x - 0.12, 2.4, SIGNAL.z];

/** Metres per phone model unit (the phone is modelled 1.03 units tall ≈ 146 mm). */
export const PHONE_SCALE = 0.142;

/** How far the mounted phone leans back from upright: flat enough to read on the bar. */
const MOUNT_TILT = (50 * Math.PI) / 180;
/** Display facing the rider (−x), leaning back by MOUNT_TILT. */
export const MOUNT_ROTATION = new Quaternion().setFromEuler(new Euler(0, -Math.PI / 2, -MOUNT_TILT, "ZYX"));

/** Where the phone floats beside the welcome text: in front of and above the bike. */
export const PHONE_HERO = new Vector3(0.9, 1.3, 1.9);

/** Crank angle (radians, about +z) for a distance ridden in metres. */
export const crankAngle = (metres: number) => -metres / BIKE.wheelRadius / BIKE.gear;

/** The bike's moving body (set by the bike scene), which the mounted phone follows. */
export const bikeRig: { body: Object3D | null } = { body: null };

const mount = new Vector3(...BIKE.phoneMount);

/** Mount pose in world space. */
export function mountPose(position: Vector3, rotation: Quaternion): void {
  position.copy(mount);
  rotation.copy(MOUNT_ROTATION);
  const body = bikeRig.body;
  if (!body) return;
  body.updateWorldMatrix(true, false);
  position.applyMatrix4(body.matrixWorld);
  rotation.premultiply(body.getWorldQuaternion(new Quaternion()));
}
