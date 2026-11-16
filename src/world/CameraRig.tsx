import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { type Fog, type FogExp2, type PerspectiveCamera, Vector3 } from "three";
import { storyNow } from "../story/store";
import { rail, sampleRail } from "./cameraRail";

/** Fraction of the screen width the scene moves right on desktop. */
const SCENE_SHIFT = 0.13;

/**
 * Distance fog that scales with how far the camera is from what it looks at.
 * Close up (the phone) the city around it is fogged away; as the camera pulls
 * back, the world emerges. This is what lets one world hold every chapter.
 */
function scaleFog(fog: Fog | FogExp2 | null, distance: number) {
  if (!fog || !("near" in fog)) return;
  fog.near = distance * 6;
  fog.far = distance * 30;
}

/** Drives the camera along the rail from the scroll progress, with damping. */
export function CameraRig() {
  const target = useRef(new Vector3());
  const goalPos = useRef(new Vector3());
  const goalTarget = useRef(new Vector3());
  const first = useRef(true);

  useFrame((state, dt) => {
    const camera = state.camera as PerspectiveCamera;
    const { progress, reducedMotion } = storyNow();
    const pose = sampleRail(rail, progress, reducedMotion);
    goalPos.current.set(...pose.position);
    goalTarget.current.set(...pose.target);

    // frame-rate independent damping; jump on first frame and with reduced motion
    const k = first.current || reducedMotion ? 1 : 1 - Math.exp(-dt * 5);
    first.current = false;
    camera.position.lerp(goalPos.current, k);
    target.current.lerp(goalTarget.current, k);
    camera.lookAt(target.current);

    // keep depth precision across a scale range of ~1 to ~10⁵ units
    const distance = camera.position.distanceTo(target.current);
    scaleFog(state.scene.fog, distance);
    const fov = camera.fov + (pose.fov - camera.fov) * k;
    const near = distance / 200;
    const far = distance * 40;
    // on wide screens the text column sits left, so shift the scene right
    const { width, height } = state.size;
    const aspect = width / height;
    const shift = width >= 768 ? SCENE_SHIFT : 0;
    const filmOffset = -shift * 2 * camera.filmGauge * Math.tan((fov * Math.PI) / 360) * Math.max(aspect, 1);
    if (
      Math.abs(camera.fov - fov) > 1e-3 ||
      Math.abs(camera.near - near) > near * 0.05 ||
      Math.abs(camera.filmOffset - filmOffset) > 1e-3
    ) {
      camera.fov = fov;
      camera.near = near;
      camera.far = far;
      camera.filmOffset = filmOffset;
      camera.updateProjectionMatrix();
    }
  });

  return null;
}
