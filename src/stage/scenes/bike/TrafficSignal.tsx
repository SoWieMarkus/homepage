import { useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import type { Group } from "three";
import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  type MeshBasicMaterial,
  Points,
  ShaderMaterial,
  Vector3,
} from "three";
import { palette } from "../../palette";
import { SIGNAL, SIGNAL_LAMPS } from "./bike";
import type { Light } from "./loop";

/*
 * One light of the green wave: a post at the kerb with the head on top,
 * lamps facing the rider (−x), a stop line. It slides towards the rider as
 * they ride; the lit lamp glows. Metres, relative to the mast.
 */

const HOUSING = { w: 0.26, h: 0.72 } as const;
const HEAD_Z = SIGNAL.z;
/** The glow sits right on the lenses (their face is 0.106 m in front of the mast). */
const GLOW_X = SIGNAL.x - 0.11;

function createGlow(): Points {
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new Float32BufferAttribute(
      SIGNAL_LAMPS.flatMap((y) => [GLOW_X, y, HEAD_Z]),
      3,
    ),
  );
  geometry.setAttribute("aLamp", new Float32BufferAttribute([0, 1, 2], 1));
  const material = new ShaderMaterial({
    uniforms: {
      uOn: { value: new Vector3(1, 0, 0) },
      uWorldSize: { value: 0.5 },
      uHalfHeight: { value: 300 },
      uPixelRatio: { value: 1 },
      uOpacity: { value: 1 },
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
        // depth-test the glow from a little closer to the camera (same spot on screen),
        // so the lamp's own visors and housing don't cut it in half, while the
        // rider and the bike still hide it
        vec4 front = vec4(mv.xyz + normalize(-mv.xyz) * 0.35, 1.0);
        gl_Position = projectionMatrix * front;
        float px = uWorldSize * projectionMatrix[1][1] * uHalfHeight / -mv.z;
        vOn = aLamp < 0.5 ? uOn.x : aLamp < 1.5 ? uOn.y : uOn.z;
        vColor = aLamp < 0.5 ? vec3(1.0, 0.24, 0.18) : aLamp < 1.5 ? vec3(1.0, 0.62, 0.12) : vec3(0.32, 0.95, 0.5);
        gl_PointSize = clamp(px * (0.3 + 0.7 * vOn), 4.0 * uPixelRatio, 140.0 * uPixelRatio);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec3 vColor;
      varying float vOn;
      void main() {
        float r = length(gl_PointCoord - 0.5) * 2.0;
        if (r > 1.0) discard;
        float core = smoothstep(0.22, 0.0, r);
        float halo = exp(-r * r * 4.0) * 0.85;
        vec3 lit = mix(vColor, vec3(1.0, 0.95, 0.9), core * 0.5) * (core + halo) * vOn * uOpacity;
        // the canvas is transparent: alpha must grow with the light, or dim pixels punch black holes
        gl_FragColor = vec4(lit, clamp(max(lit.r, max(lit.g, lit.b)), 0.0, 1.0));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    // additive in colour and alpha (ONE, ONE), matching the premultiplied canvas
    premultipliedAlpha: true,
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  points.userData.selfFade = true;
  return points;
}

const ON: Record<Light["signal"], [number, number, number]> = {
  red: [1, 0, 0],
  redAmber: [1, 1, 0],
  green: [0, 0, 1],
};

/** Lens colours: dull when off, bright when lit. */
const LENS = [
  [new Color("#3a1714"), new Color("#ff5a48")],
  [new Color("#3a2a10"), new Color("#ffb648")],
  [new Color("#123322"), new Color("#7dffa8")],
] as const;

/** Lamp glow, eased on and off like real bulbs, not instantly. */
class Lamps {
  readonly glow = createGlow();
  private readonly on = new Vector3();

  update(
    signal: Light["signal"],
    opacity: number,
    dt: number,
    halfHeight: number,
    pixelRatio: number,
    lenses: (MeshBasicMaterial | null)[],
  ) {
    const target = ON[signal];
    const k = 1 - Math.exp(-dt * 14);
    const v = this.on;
    v.set(v.x + (target[0] - v.x) * k, v.y + (target[1] - v.y) * k, v.z + (target[2] - v.z) * k);
    const u = (this.glow.material as ShaderMaterial).uniforms;
    (u.uOn!.value as Vector3).copy(v);
    u.uHalfHeight!.value = halfHeight;
    u.uPixelRatio!.value = pixelRatio;
    u.uOpacity!.value = opacity;
    this.glow.visible = opacity > 0.01;
    lenses.forEach((m, i) => {
      const [off, lit] = LENS[i] ?? LENS[0];
      m?.color.lerpColors(off, lit, Math.min(1, v.getComponent(i)));
    });
  }

  dispose() {
    this.glow.geometry.dispose();
    (this.glow.material as ShaderMaterial).dispose();
  }
}

export function TrafficSignal({ light, opacity }: { light: () => Light; opacity: () => number }) {
  const group = useRef<Group>(null);
  const [lamps] = useState(() => new Lamps());
  useEffect(() => () => lamps.dispose(), [lamps]);
  const lenses = useRef<(MeshBasicMaterial | null)[]>([]);
  useFrame(({ gl, size }, dt) => {
    const l = light();
    const g = group.current;
    if (g) {
      g.position.x = l.distance;
      g.visible = l.distance > -25 && l.distance < 80;
    }
    lamps.update(l.signal, opacity(), dt, size.height / 2, gl.getPixelRatio(), lenses.current);
  });

  const metal = <meshStandardMaterial color={palette.surfaceDark} roughness={0.6} metalness={0.3} />;
  return (
    <group ref={group}>
      {/* stop line */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-0.6, 0.002, 0.05]}>
        <planeGeometry args={[0.25, 1.6]} />
        <meshStandardMaterial color={palette.marking} roughness={0.8} />
      </mesh>
      {/* post at the kerb, reaching into the housing */}
      <mesh position={[SIGNAL.x, SIGNAL.height / 2, SIGNAL.z]}>
        <cylinderGeometry args={[0.045, 0.06, SIGNAL.height, 12]} />
        {metal}
      </mesh>
      {/* housing with visors and lenses facing the rider */}
      <group position={[SIGNAL.x, SIGNAL_LAMPS[1], HEAD_Z]}>
        <mesh>
          <boxGeometry args={[0.2, HOUSING.h, HOUSING.w]} />
          <meshStandardMaterial color="#1b2830" roughness={0.7} />
        </mesh>
        <mesh position={[0.11, 0, 0]}>
          <boxGeometry args={[0.015, HOUSING.h + 0.16, HOUSING.w + 0.16]} />
          <meshStandardMaterial color="#121c22" roughness={0.8} />
        </mesh>
        {SIGNAL_LAMPS.map((y, i) => (
          <group key={y} position={[-0.1, y - SIGNAL_LAMPS[1], 0]}>
            <mesh position={[-0.05, 0.09, 0]}>
              <boxGeometry args={[0.1, 0.012, 0.18]} />
              <meshStandardMaterial color="#1b2830" roughness={0.7} />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.075, 0.075, 0.012, 20]} />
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
      <primitive object={lamps.glow} />
    </group>
  );
}
