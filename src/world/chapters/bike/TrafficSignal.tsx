import { useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  type Group,
  type MeshBasicMaterial,
  ShaderMaterial,
  Vector3,
} from "three";
import { storyNow } from "../../../story/store";
import { palette } from "../../palette";
import { M, phase, SIGNAL_SWITCH, signalDistance, signalState, T } from "./rig";

/*
 * The traffic light the rider looks up to: it stands at the kerb on the
 * right, its arm reaches over the lane, the lamps face the rider (−x). A
 * solid street object; the lit lamp glows. Bike frame, metres.
 */

const MAST = { z: 2.2, height: 5.0 } as const;
const ARM = 1.6;
const HOUSING = { y: MAST.height - 0.6, w: 0.34, h: 1.0 } as const;
/** Lamps from the top: red, amber, green. */
const LAMPS = [0.32, 0, -0.32] as const;

/** Soft glow per lamp; `uOn` says how lit each one is. */
function glowMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      uOn: { value: new Vector3(1, 0, 0) },
      uWorldSize: { value: 1.25 * M },
      uHalfHeight: { value: 300 },
      uPixelRatio: { value: 1 },
    },
    vertexShader: /* glsl */ `
      attribute float aLamp;
      uniform vec3 uOn;
      uniform float uWorldSize;
      uniform float uHalfHeight;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vOn;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float px = uWorldSize * projectionMatrix[1][1] * uHalfHeight / -mv.z;
        vOn = aLamp < 0.5 ? uOn.x : aLamp < 1.5 ? uOn.y : uOn.z;
        vColor = aLamp < 0.5 ? vec3(1.0, 0.24, 0.18) : aLamp < 1.5 ? vec3(1.0, 0.62, 0.12) : vec3(0.32, 0.95, 0.5);
        // unlit lamps are only a dull disc, lit ones bloom
        gl_PointSize = clamp(px * (0.45 + 0.55 * vOn), 5.0 * uPixelRatio, 80.0 * uPixelRatio);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vOn;
      void main() {
        float r = length(gl_PointCoord - 0.5) * 2.0;
        if (r > 1.0) discard;
        float core = smoothstep(0.22, 0.0, r);
        float halo = exp(-r * r * 4.0) * 0.85;
        vec3 lit = mix(vColor, vec3(1.0, 0.95, 0.9), core * 0.5) * (core + halo);
        vec3 dull = vColor * 0.12 * core;
        gl_FragColor = vec4(mix(dull, lit, vOn), 1.0);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
}

function createSignal() {
  const lamps = new BufferGeometry();
  lamps.setAttribute(
    "position",
    new Float32BufferAttribute(
      LAMPS.flatMap((y) => [-HOUSING.w / 2 - 0.02, HOUSING.y + y, -ARM]),
      3,
    ),
  );
  lamps.setAttribute("aLamp", new Float32BufferAttribute([0, 1, 2], 1));
  return { lamps, glow: glowMaterial() };
}
type Signal = ReturnType<typeof createSignal>;

function disposeSignal(s: Signal) {
  s.lamps.dispose();
  s.glow.dispose();
}

/** Lamp intensities at progress p, with a short flare as green comes on. */
function lampsAt(p: number, out: Vector3): Vector3 {
  const state = signalState(p);
  const flare = 1 + 0.6 * (1 - phase([SIGNAL_SWITCH.green, SIGNAL_SWITCH.green + 0.015], p));
  if (state === "red") return out.set(1, 0, 0);
  if (state === "redAmber") return out.set(1, 1, 0);
  return out.set(0, 0, flare);
}

/** Lens colours: dull when off, bright when lit. */
const LENS = [
  [new Color("#3a1714"), new Color("#ff5a48")],
  [new Color("#3a2a10"), new Color("#ffb648")],
  [new Color("#123322"), new Color("#7dffa8")],
] as const;

function updateSignal(
  s: Signal,
  lenses: (MeshBasicMaterial | null)[],
  p: number,
  halfHeight: number,
  pixelRatio: number,
) {
  const u = s.glow.uniforms;
  const on = lampsAt(p, u.uOn!.value as Vector3);
  lenses.forEach((m, i) => {
    const [off, lit] = LENS[i] ?? LENS[0];
    m?.color.lerpColors(off, lit, Math.min(1, on.getComponent(i)));
  });
  u.uHalfHeight!.value = halfHeight;
  u.uPixelRatio!.value = pixelRatio;
}

/** Visible while the rider rides up to it and through it. */
const visibleAt = (p: number) => p > T.signal[0] - 0.02 && p < T.signal[1] + 0.02;

export function TrafficSignal() {
  const [signal] = useState(createSignal);
  useEffect(() => () => disposeSignal(signal), [signal]);
  const group = useRef<Group>(null);
  const lenses = useRef<(MeshBasicMaterial | null)[]>([]);

  useFrame(({ gl }) => {
    const g = group.current;
    if (!g) return;
    const p = storyNow().progress;
    g.visible = visibleAt(p);
    if (!g.visible) return;
    g.position.set(signalDistance(p), 0, MAST.z);
    updateSignal(signal, lenses.current, p, gl.domElement.height / 2, gl.getPixelRatio());
  });

  return (
    <group ref={group} visible={false}>
      {/* mast and arm over the lane */}
      <mesh position={[0, MAST.height / 2, 0]}>
        <cylinderGeometry args={[0.06, 0.08, MAST.height, 12]} />
        <meshStandardMaterial color={palette.surfaceDark} roughness={0.6} metalness={0.3} />
      </mesh>
      <mesh position={[0, MAST.height, -ARM / 2]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.045, 0.045, ARM, 10]} />
        <meshStandardMaterial color={palette.surfaceDark} roughness={0.6} metalness={0.3} />
      </mesh>
      <mesh position={[0, MAST.height - (MAST.height - HOUSING.y - HOUSING.h / 2) / 2, -ARM]}>
        <cylinderGeometry args={[0.03, 0.03, MAST.height - HOUSING.y - HOUSING.h / 2, 8]} />
        <meshStandardMaterial color={palette.surfaceDark} />
      </mesh>
      {/* housing with a back plate, visors and lenses facing the rider */}
      <group position={[0, HOUSING.y, -ARM]}>
        <mesh>
          <boxGeometry args={[0.3, HOUSING.h, HOUSING.w]} />
          <meshStandardMaterial color="#1b2830" roughness={0.7} />
        </mesh>
        <mesh position={[0.16, 0, 0]}>
          <boxGeometry args={[0.02, HOUSING.h + 0.22, HOUSING.w + 0.22]} />
          <meshStandardMaterial color="#121c22" roughness={0.8} />
        </mesh>
        {LAMPS.map((y, i) => (
          <group key={y} position={[-0.15, y, 0]}>
            <mesh position={[-0.07, 0.12, 0]}>
              <boxGeometry args={[0.15, 0.015, 0.25]} />
              <meshStandardMaterial color="#1b2830" roughness={0.7} />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.1, 0.1, 0.015, 20]} />
              <meshBasicMaterial
                ref={(m) => {
                  lenses.current[i] = m;
                }}
                toneMapped={false}
              />
            </mesh>
          </group>
        ))}
      </group>
      <points geometry={signal.lamps} material={signal.glow} raycast={() => {}} frustumCulled={false} />
    </group>
  );
}

/** Where the lamps hang relative to the light's foot (for aiming the camera). */
export const SIGNAL_HEAD = { y: HOUSING.y, z: MAST.z - ARM } as const;
