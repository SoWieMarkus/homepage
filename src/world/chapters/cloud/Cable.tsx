import { useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import { Color, DoubleSide, type Group, Mesh, ShaderMaterial, TubeGeometry } from "three";
import { storyNow } from "../../../story/store";
import { Label } from "../../annotations/Label";
import { palette } from "../../palette";
import { CABLE, CABLE_LENGTH, CABLE_RADIUS } from "./fibre";
import { T } from "./timing";

/*
 * The fibre as something you can fly through. Inside: strands of glass along
 * the walls with light pulses racing along them, and faint rings every few
 * metres so the speed reads. Outside: a dark sheath; only the open shaft at
 * the wind farm glows.
 */

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uLength;
  uniform vec3 uWire;
  uniform vec3 uAccent;
  uniform vec3 uSheath;
  varying vec2 vUv;

  const float STRANDS = 18.0;

  void main() {
    if (!gl_FrontFacing) {
      float along = vUv.x * uLength;
      float around = vUv.y * STRANDS;
      float strand = floor(around);
      float line = 1.0 - smoothstep(0.03, 0.12, abs(fract(around) - 0.5));
      // light pulses racing along each strand, each at its own phase
      float pulse = pow(fract(along / 70.0 - uTime * 1.6 + strand * 0.37), 16.0);
      // rings every 20 m, so the speed reads
      float ring = smoothstep(0.92, 1.0, fract(along / 20.0));
      vec3 color = vec3(0.025, 0.055, 0.075);
      color += uWire * line * 0.28 + uWire * ring * 0.16;
      color += uAccent * line * pulse * 1.6;
      gl_FragColor = vec4(color, 1.0);
    } else {
      gl_FragColor = vec4(uSheath, 1.0);
    }
  }
`;

function createCable() {
  const material = new ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uLength: { value: CABLE_LENGTH },
      uWire: { value: new Color(palette.wire) },
      uAccent: { value: new Color(palette.accent) },
      uSheath: { value: new Color(palette.ground) },
    },
    vertexShader,
    fragmentShader,
    side: DoubleSide,
  });
  const mesh = new Mesh(new TubeGeometry(CABLE, 1800, CABLE_RADIUS, 18, false), material);
  mesh.frustumCulled = false;
  mesh.raycast = () => {};
  return mesh;
}

function setTime(cable: Mesh, time: number) {
  (cable.material as ShaderMaterial).uniforms.uTime!.value = time;
}

/** The cable exists only around the dive (it is underground, but never draw what nobody sees). */
const around = (p: number) => p > T.cable[0] - 0.08 && p < T.cable[1] + 0.003;
const shaftLabel = () => {
  const p = storyNow().progress;
  const v = p > T.cable[0] - 0.06 && p < T.cable[0] + 0.01 ? 1 : 0;
  return { value: 0.85 + 0.15 * v, exiting: false };
};

export function Cable() {
  const [cable] = useState(createCable);
  useEffect(
    () => () => {
      cable.geometry.dispose();
      (cable.material as ShaderMaterial).dispose();
    },
    [cable],
  );
  const group = useRef<Group>(null);

  useFrame(({ clock }) => {
    if (!group.current) return;
    const { progress, reducedMotion } = storyNow();
    group.current.visible = around(progress);
    if (!group.current.visible) return;
    setTime(cable, reducedMotion ? 0 : clock.elapsedTime);
  });

  const top = CABLE.getPointAt(0);
  return (
    <group ref={group} visible={false}>
      <primitive object={cable} />
      {/* the open shaft glows */}
      <mesh position={top} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[CABLE_RADIUS + 0.4, 0.5, 8, 40]} />
        <meshBasicMaterial color={palette.accent} toneMapped={false} />
      </mesh>
      <Label position={[top.x, top.y + 14, top.z]} reveal={shaftLabel}>
        FIBRE · WIND FARM → DATA HALL WALLDORF
      </Label>
    </group>
  );
}
