import { useFrame, useThree } from "@react-three/fiber";
import { useRef } from "react";
import { type PerspectiveCamera, Vector3 } from "three";
import { storyNow } from "../story/store";
import { rail, sampleRail } from "./cameraRail";

/** Drives the camera along the rail from the scroll progress, with damping. */
export function CameraRig() {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const target = useRef(new Vector3());
  const goalPos = useRef(new Vector3());
  const goalTarget = useRef(new Vector3());
  const first = useRef(true);

  useFrame((_, dt) => {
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

    // keep depth precision across a scale range of ~1 to ~300 units
    const distance = camera.position.distanceTo(target.current);
    const fov = camera.fov + (pose.fov - camera.fov) * k;
    const near = distance / 200;
    const far = distance * 40;
    if (Math.abs(camera.fov - fov) > 1e-3 || Math.abs(camera.near - near) > near * 0.05) {
      camera.fov = fov;
      camera.near = near;
      camera.far = far;
      camera.updateProjectionMatrix();
    }
  });

  return null;
}
