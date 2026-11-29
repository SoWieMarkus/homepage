import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { DirectionalLight, HemisphereLight } from "three";
import { presenceOf } from "./registry";
import { sceneIndex } from "./scenes";

const TWIN = sceneIndex("twin");

/**
 * Shared studio light for the scenes. The twin brings its own sun (a day
 * goes by there), so the fixed key light steps back while it is on stage.
 */
export function StageLights() {
  const key = useRef<DirectionalLight>(null);
  const sky = useRef<HemisphereLight>(null);
  useFrame(() => {
    const twin = presenceOf(TWIN);
    if (key.current) key.current.intensity = 1.7 * (1 - twin);
    if (sky.current) sky.current.intensity = 1.3 - 0.5 * twin;
  });
  return (
    <>
      <hemisphereLight ref={sky} args={["#e8f0ff", "#1a2230", 1.3]} />
      <directionalLight ref={key} position={[3, 5, 4]} intensity={1.7} />
    </>
  );
}
