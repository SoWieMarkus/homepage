import { useFrame } from "@react-three/fiber";
import type { PerspectiveCamera } from "three";
import { directorNow } from "./director";
import { cameraBlend } from "./flow";
import { handles, rig, type View } from "./registry";
import { blendPose, flightProgress, handoffCamera, isHandoff, phoneRig } from "./scenes/phone/flight";
import { sceneIndex } from "./scenes";

const NARROW = 767;
const PHONE = sceneIndex("phone");
const BIKE = sceneIndex("bike");

const distance = (p: readonly number[], t: readonly number[]) =>
  Math.hypot(...p.map((v, i) => v - (t[i] ?? 0)));

/** Blends between the two scenes' camera poses and frames the target on screen. */
export function CameraRig() {
  useFrame((state) => {
    const camera = state.camera as PerspectiveCamera;
    const { flow, reducedMotion } = directorNow();
    const { width, height } = state.size;
    const view: View = { aspect: width / Math.max(1, height), narrow: width <= NARROW };
    const a = handles[flow.from]?.camera(view);
    const b = handles[flow.to]?.camera(view);
    if (!a || !b) return;

    // the phone's flight to the bar has its own camera; every other transition blends
    const handoff = isHandoff(flow) && !reducedMotion;
    const phone = handles[PHONE]?.camera(view);
    const bike = handles[BIKE]?.camera(view);
    const pose =
      handoff && phone && bike
        ? handoffCamera(flightProgress(flow), phone, bike, phoneRig.position)
        : blendPose(a, b, cameraBlend(flow));

    // a slow breath so resting scenes never look frozen
    const time = state.clock.elapsedTime;
    const sway = reducedMotion ? 0 : 1;
    const dist = distance(pose.position, pose.target);
    const sx = Math.sin(time * 0.21) * 0.012 * dist * sway;
    const sy = Math.sin(time * 0.17 + 1) * 0.008 * dist * sway;

    camera.position.set(pose.position[0] + sx, pose.position[1] + sy, pose.position[2]);
    camera.lookAt(...pose.target);
    camera.fov = pose.fov;
    rig.distance = dist;
    // depth range follows the scale of the shot: millimetres at the phone, a planet at the globe
    camera.near = Math.max(0.005, rig.distance * 0.01);
    camera.far = Math.max(50, rig.distance * 40);

    // move the target to its place on screen (beside the text, not under it)
    const [fx, fy] = pose.frame;
    camera.setViewOffset(width, height, -(fx - 0.5) * width, -(fy - 0.5) * height, width, height);
    camera.updateProjectionMatrix();
  });
  return null;
}
