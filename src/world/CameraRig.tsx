import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { type Fog, type FogExp2, type PerspectiveCamera, Vector3 } from "three";
import { storyNow } from "../story/store";
import { portraitFov, rail, sampleRail } from "./cameraRail";
import { lookPresence } from "./chapters/bike/rig";
import { cableActive, cablePose } from "./chapters/cloud/fibre";
import { GLOBE_CENTRE, NORTH_AXIS } from "./chapters/cloud/earth";
import { hallPresence, spinPresence } from "./chapters/cloud/timing";
import { listenLookAround, lookOffset, turnTarget } from "./lookAround";

/** Fraction of the screen width the scene moves right on desktop. */
const SCENE_SHIFT = 0.13;
/** Fraction of the screen height the scene moves up on phones (panel below)… */
const SCENE_LIFT = 0.14;
/** …or down, in the data hall, where the Cortex console sits on top instead. */
const HALL_DROP = -0.12;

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

const WORLD_UP = new Vector3(0, 1, 0);

/** Turn a world point around the Earth's axis through the globe's centre. */
function orbitAxis(v: Vector3, angle: number) {
  v.sub(GLOBE_CENTRE).applyAxisAngle(NORTH_AXIS, angle).add(GLOBE_CENTRE);
}

/** Drives the camera along the rail from the scroll progress, with damping. */
export function CameraRig() {
  const target = useRef(new Vector3());
  const goalPos = useRef(new Vector3());
  const goalTarget = useRef(new Vector3());
  const first = useRef(true);
  const spinAngle = useRef(0);
  useEffect(listenLookAround, []);

  useFrame((state, dt) => {
    const camera = state.camera as PerspectiveCamera;
    const { progress, reducedMotion } = storyNow();
    const pose = sampleRail(rail, progress, reducedMotion);
    goalPos.current.set(...pose.position);
    goalTarget.current.set(...pose.target);
    // through the rider's eyes the visitor may look around a little
    const look = lookOffset(dt);
    const free = reducedMotion ? 0 : lookPresence(progress);
    if (free > 0) turnTarget(goalPos.current, goalTarget.current, look.yaw * free, look.pitch * free);
    // inside the fibre the camera rides the cable's centre line (no shortcuts through its walls)
    const inCable = cableActive(progress);
    if (inCable) {
      const c = cablePose(progress);
      goalPos.current.set(...c.position);
      goalTarget.current.set(...c.target);
      pose.fov = c.fov;
    }

    // the finale: the globe turns on its own (the camera circles it westward
    // around the Earth's axis, so the surface moves east), north drifting up
    const spin = reducedMotion ? 0 : spinPresence(progress);
    spinAngle.current = spin > 0 ? spinAngle.current + dt * 0.09 * spin : 0;
    if (spin > 0) {
      const angle = -spinAngle.current * spin;
      orbitAxis(goalPos.current, angle);
      orbitAxis(goalTarget.current, angle);
    }
    camera.up.copy(WORLD_UP).lerp(NORTH_AXIS, spin).normalize();

    // frame-rate independent damping; jump on first frame and with reduced motion
    const k = first.current || reducedMotion || inCable ? 1 : 1 - Math.exp(-dt * 5);
    first.current = false;
    camera.position.lerp(goalPos.current, k);
    target.current.lerp(goalTarget.current, k);
    camera.lookAt(target.current);

    // keep depth precision across a scale range of ~1 to ~10⁵ units
    const distance = camera.position.distanceTo(target.current);
    scaleFog(state.scene.fog, distance);
    const { width, height } = state.size;
    const aspect = width / height;
    const fov = camera.fov + (portraitFov(pose.fov, aspect) - camera.fov) * k;
    const near = distance / 200;
    const far = distance * 40;
    // on wide screens the text column sits left, so shift the scene right;
    // on phones the text sits at the bottom, so lift the scene
    const wide = width >= 768;
    const shift = wide ? SCENE_SHIFT : 0;
    const hall = hallPresence(progress);
    const lift = wide ? 0 : Math.round(height * (SCENE_LIFT + (HALL_DROP - SCENE_LIFT) * hall));
    const view = camera.view?.enabled ? camera.view : null;
    const filmOffset = -shift * 2 * camera.filmGauge * Math.tan((fov * Math.PI) / 360) * Math.max(aspect, 1);
    if (
      Math.abs(camera.fov - fov) > 1e-3 ||
      Math.abs(camera.near - near) > near * 0.05 ||
      Math.abs(camera.filmOffset - filmOffset) > 1e-3 ||
      (view?.offsetY ?? 0) !== lift ||
      (view !== null && (view.fullWidth !== width || view.fullHeight !== height))
    ) {
      if (lift > 0) camera.setViewOffset(width, height, 0, lift, width, height);
      else camera.clearViewOffset();
      camera.fov = fov;
      camera.near = near;
      camera.far = far;
      camera.filmOffset = filmOffset;
      camera.updateProjectionMatrix();
    }
  });

  return null;
}
