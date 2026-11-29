import { Quaternion, Vector3 } from "three";
import { type Flow, resting, solidPresence } from "../../flow";
import { smoothstep } from "../../lib/ease";
import { sceneIndex } from "../../scenes";

/*
 * The one transition that is not a point cloud: scrolling on from the phone
 * makes it spin away and land on the bike's handlebar.
 */

const PHONE = sceneIndex("phone");
const BIKE = sceneIndex("bike");

const isHandoff = (f: Flow) => (f.from === PHONE && f.to === BIKE) || (f.from === BIKE && f.to === PHONE);

/** 0 = beside the welcome text, 1 = on the handlebar. */
export function flightProgress(f: Flow): number {
  if (f.from === PHONE && f.to === BIKE) return f.t;
  if (f.from === BIKE && f.to === PHONE) return 1 - f.t;
  if (resting(f)) return f.to === PHONE ? 0 : 1;
  // any other transition: the phone is wherever its scene is
  return f.from === PHONE || f.to === PHONE ? 0 : 1;
}

/** The phone never dissolves on its way to the bike; it rides along with it after. */
export function phonePresence(f: Flow): number {
  if (isHandoff(f)) return 1;
  return Math.max(solidPresence(f, PHONE), solidPresence(f, BIKE));
}

/** Whether the bike scene should rise from the ground (instead of from the phone's points). */
export const groundForPhone = (partner: number) => partner === BIKE;

/** Eased flight: lift off, spin, land well before the camera settles. */
export const flightEase = (k: number) => smoothstep(0.04, 0.8, k);

const UP = new Vector3(0, 1, 0);
const spin = new Quaternion();
const control = new Vector3();

/**
 * Pose along the flight for eased progress `e`: a lifted arc from `from` to
 * `to`, slerping the orientation with one full turn about the vertical.
 */
export function flightPose(
  e: number,
  from: { position: Vector3; rotation: Quaternion },
  to: { position: Vector3; rotation: Quaternion },
  outPosition: Vector3,
  outRotation: Quaternion,
): void {
  control.copy(from.position).lerp(to.position, 0.5);
  control.y += 0.12 + 0.08 * from.position.distanceTo(to.position);
  const u = 1 - e;
  outPosition
    .copy(from.position)
    .multiplyScalar(u * u)
    .addScaledVector(control, 2 * u * e)
    .addScaledVector(to.position, e * e);
  outRotation.copy(from.rotation).slerp(to.rotation, e);
  spin.setFromAxisAngle(UP, Math.PI * 2 * e);
  outRotation.premultiply(spin);
}
