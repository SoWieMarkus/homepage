import { Vector3 } from "three";

/*
 * Looking around through the rider's eyes: the pointer's place on screen
 * becomes a small turn of the head (mouse: just move it; touch: where the
 * finger is). The camera rig blends it in only while the story allows it.
 */

const DEG = Math.PI / 180;
/** Furthest the view may turn (radians): down far enough to read the phone, up to the street ahead. */
export const LOOK_LIMIT = { yaw: 25 * DEG, up: 12 * DEG, down: 30 * DEG } as const;

const goal = { yaw: 0, pitch: 0 };
const current = { yaw: 0, pitch: 0 };
let listening = false;
let idleTimer = 0;

function onPointer(e: PointerEvent) {
  const x = e.clientX / window.innerWidth - 0.5;
  const y = e.clientY / window.innerHeight - 0.5;
  goal.yaw = -x * 2 * LOOK_LIMIT.yaw;
  goal.pitch = -y * 2 * (y < 0 ? LOOK_LIMIT.up : LOOK_LIMIT.down);
  // drift back to straight ahead when the pointer rests or leaves
  window.clearTimeout(idleTimer);
  idleTimer = window.setTimeout(recentre, 2500);
}

function recentre() {
  goal.yaw = 0;
  goal.pitch = 0;
}

/** Start following the pointer (idempotent); returns a stop function. */
export function listenLookAround(): () => void {
  if (listening) return () => {};
  listening = true;
  window.addEventListener("pointermove", onPointer, { passive: true });
  window.addEventListener("pointerdown", onPointer, { passive: true });
  document.addEventListener("pointerleave", recentre);
  return () => {
    listening = false;
    window.removeEventListener("pointermove", onPointer);
    window.removeEventListener("pointerdown", onPointer);
    document.removeEventListener("pointerleave", recentre);
    window.clearTimeout(idleTimer);
    recentre();
  };
}

/** Damped look offset for this frame. */
export function lookOffset(dt: number): { yaw: number; pitch: number } {
  const k = 1 - Math.exp(-dt * 4);
  current.yaw += (goal.yaw - current.yaw) * k;
  current.pitch += (goal.pitch - current.pitch) * k;
  return current;
}

const up = new Vector3(0, 1, 0);
const right = new Vector3();
const dir = new Vector3();

/** Turn `target` around `position` by yaw (about world up) and pitch (about the view's right axis). */
export function turnTarget(position: Vector3, target: Vector3, yaw: number, pitch: number): void {
  dir.subVectors(target, position);
  dir.applyAxisAngle(up, yaw);
  right.crossVectors(dir, up).normalize();
  dir.applyAxisAngle(right, pitch);
  target.addVectors(position, dir);
}
