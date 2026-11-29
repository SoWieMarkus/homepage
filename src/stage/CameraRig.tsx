import { useFrame } from "@react-three/fiber";
import type { PerspectiveCamera } from "three";
import { directorNow } from "./director";
import { cameraBlend } from "./flow";
import { lerp } from "./lib/ease";
import { handles, rig, type View } from "./registry";

const NARROW = 767;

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
    const t = cameraBlend(flow);

    // a slow breath so resting scenes never look frozen
    const time = state.clock.elapsedTime;
    const sway = reducedMotion ? 0 : 1;
    const dist = Math.hypot(...b.position.map((v, i) => v - (b.target[i] ?? 0)));
    const sx = Math.sin(time * 0.21) * 0.012 * dist * sway;
    const sy = Math.sin(time * 0.17 + 1) * 0.008 * dist * sway;

    camera.position.set(
      lerp(a.position[0], b.position[0], t) + sx,
      lerp(a.position[1], b.position[1], t) + sy,
      lerp(a.position[2], b.position[2], t),
    );
    camera.lookAt(
      lerp(a.target[0], b.target[0], t),
      lerp(a.target[1], b.target[1], t),
      lerp(a.target[2], b.target[2], t),
    );
    camera.fov = lerp(a.fov, b.fov, t);
    const da = Math.hypot(...a.position.map((v, i) => v - (a.target[i] ?? 0)));
    rig.distance = lerp(da, dist, t);
    // depth range follows the scale of the shot: millimetres at the phone, a planet at the globe
    camera.near = Math.max(0.005, rig.distance * 0.01);
    camera.far = Math.max(50, rig.distance * 40);

    // move the target to its place on screen (beside the text, not under it)
    const fx = lerp(a.frame[0], b.frame[0], t);
    const fy = lerp(a.frame[1], b.frame[1], t);
    camera.setViewOffset(width, height, -(fx - 0.5) * width, -(fy - 0.5) * height, width, height);
    camera.updateProjectionMatrix();
  });
  return null;
}
