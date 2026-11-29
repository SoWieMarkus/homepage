import { Quaternion, Vector3 } from "three";
import { type Flow, resting, solidPresence } from "../../flow";
import { clamp01, lerp, smoothstep } from "../../lib/ease";
import type { CameraPose } from "../../registry";
import { sceneIndex } from "../../scenes";

/*
 * The one transition that is not a point cloud: scrolling on from the phone
 * makes it turn and glide down onto the bike's handlebar. The camera keeps
 * the phone in view and swings over the rider's shoulder while the bike
 * builds up around it.
 */

const PHONE = sceneIndex("phone");
const BIKE = sceneIndex("bike");

/** Seconds the handoff takes: quick, so a scroll never overshoots it. */
export const HANDOFF_DURATION = 1.6;
/** Share of the handoff after which the bike stands complete. */
const BUILD = 0.55;
/** Share of the handoff at which the phone sits on its mount. */
const LAND = 0.8;

export const isHandoff = (f: Flow) =>
  (f.from === PHONE && f.to === BIKE) || (f.from === BIKE && f.to === PHONE);

/** 0 = beside the welcome text, 1 = on the handlebar. */
export function flightProgress(f: Flow): number {
  if (f.from === PHONE && f.to === BIKE) return f.t;
  if (f.from === BIKE && f.to === PHONE) return 1 - f.t;
  if (resting(f)) return f.to === PHONE ? 0 : 1;
  // any other transition: the phone is wherever its scene is
  return f.from === PHONE || f.to === PHONE ? 0 : 1;
}

/** How far the bike has built up during the handoff (0 nothing … 1 complete). */
const built = (f: Flow) => clamp01(flightProgress(f) / BUILD);

/** The phone never dissolves on its way to the bike; it rides along with it after. */
export function phonePresence(f: Flow): number {
  if (isHandoff(f)) return 1;
  return Math.max(solidPresence(f, PHONE), solidPresence(f, BIKE));
}

/** The bike turns solid before the phone lands on it. */
export function bikePresence(f: Flow): number {
  if (isHandoff(f)) return smoothstep(0.8, 0.98, built(f));
  return solidPresence(f, BIKE);
}

/**
 * Clock for the point cloud: during the handoff it rises out of the ground
 * and settles on the bike well before the phone lands.
 */
export function morphT(f: Flow): number {
  if (!isHandoff(f)) return f.t;
  const b = built(f);
  return f.from === PHONE ? b : 1 - b;
}

/** Whether the bike scene should rise from the ground (instead of from the phone's points). */
export const groundForPhone = (partner: number) => partner === BIKE;

/** Eased flight: lift off, turn, land while the camera still shows the whole bike. */
export const flightEase = (k: number) => smoothstep(0.06, LAND, k);

const UP = new Vector3(0, 1, 0);
const spin = new Quaternion();

/**
 * Pose along the flight for eased progress `e`: a flat glide from `from`
 * down to `to`, barely above the straight line, slerping the orientation
 * with one full turn about the vertical.
 */
export function flightPose(
  e: number,
  from: { position: Vector3; rotation: Quaternion },
  to: { position: Vector3; rotation: Quaternion },
  outPosition: Vector3,
  outRotation: Quaternion,
): void {
  outPosition.copy(from.position).lerp(to.position, e);
  // a slight hover, so the phone settles onto the mount instead of hitting it
  outPosition.y += Math.sin(Math.PI * e) * 0.04;
  outRotation.copy(from.rotation).slerp(to.rotation, e);
  spin.setFromAxisAngle(UP, Math.PI * 2 * e);
  outRotation.premultiply(spin);
}

/** Where the phone is right now (written by the phone scene every frame). */
export const phoneRig = { position: new Vector3() };

type V3 = [number, number, number];

const mix = (a: readonly number[], b: readonly number[], t: number): V3 => [
  lerp(a[0] ?? 0, b[0] ?? 0, t),
  lerp(a[1] ?? 0, b[1] ?? 0, t),
  lerp(a[2] ?? 0, b[2] ?? 0, t),
];

/** Blend two camera poses. */
export function blendPose(a: CameraPose, b: CameraPose, t: number): CameraPose {
  return {
    position: mix(a.position, b.position, t),
    target: mix(a.target, b.target, t),
    fov: lerp(a.fov, b.fov, t),
    frame: [lerp(a.frame[0], b.frame[0], t), lerp(a.frame[1], b.frame[1], t)],
  };
}

/**
 * Camera during the handoff at progress `k` (0 phone … 1 bike): it keeps
 * the phone in view while swinging into the bike scene's opening shot over
 * the rider's shoulder, where the phone lands.
 */
export function handoffCamera(k: number, phone: CameraPose, bike: CameraPose, at: Vector3): CameraPose {
  const pose = blendPose(phone, bike, smoothstep(0, 0.85, k));
  // look at the phone on its way, then where the bike scene looks
  const onPhone = mix(phone.target, at.toArray(), smoothstep(0, 0.08, k));
  pose.target = mix(onPhone, bike.target, smoothstep(0.55, 0.95, k));
  return pose;
}
