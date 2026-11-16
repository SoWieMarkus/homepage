import { useFrame } from "@react-three/fiber";
import { type ReactNode, type RefObject, useLayoutEffect, useMemo, useRef } from "react";
import { type Group, type Material, type Mesh, Quaternion, Vector3 } from "three";
import { setOpacity } from "../../mutate";
import { palette } from "../../palette";
import { BIKE, RIDER } from "./rig";

type V3 = readonly [number, number, number];
const UP = new Vector3(0, 1, 0);

function between(a: V3, b: V3) {
  const from = new Vector3(...a);
  const to = new Vector3(...b);
  const dir = to.clone().sub(from);
  return {
    position: from.clone().add(to).multiplyScalar(0.5),
    quaternion: new Quaternion().setFromUnitVectors(UP, dir.clone().normalize()),
    length: dir.length(),
  };
}

/** Cylinder from a to b (metres). */
export function Tube({ a, b, r, color = palette.surface }: { a: V3; b: V3; r: number; color?: string }) {
  const { position, quaternion, length } = useMemo(() => between(a, b), [a, b]);
  return (
    <mesh position={position} quaternion={quaternion}>
      <cylinderGeometry args={[r, r, length, 8]} />
      <meshStandardMaterial color={color} roughness={0.6} metalness={0.2} />
    </mesh>
  );
}

/** Capsule from a to b, for limbs. */
export function Limb({ a, b, r, color = palette.body }: { a: V3; b: V3; r: number; color?: string }) {
  const { position, quaternion, length } = useMemo(() => between(a, b), [a, b]);
  return (
    <mesh position={position} quaternion={quaternion}>
      <capsuleGeometry args={[r, Math.max(0.001, length - 2 * r), 4, 10]} />
      <meshStandardMaterial color={color} roughness={0.85} />
    </mesh>
  );
}

const side = (p: V3, z: number): V3 => [p[0], p[1], z];

function Wheel({ hub, spin }: { hub: V3; spin: RefObject<Group | null> }) {
  const r = BIKE.wheelRadius;
  return (
    <group position={hub}>
      <group ref={spin}>
        <mesh>
          <torusGeometry args={[r, 0.02, 8, 36]} />
          <meshStandardMaterial color={palette.surfaceDark} roughness={0.9} />
        </mesh>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <mesh key={i} rotation={[0, 0, (i * Math.PI) / 6]}>
            <boxGeometry args={[0.006, r * 2 - 0.03, 0.006]} />
            <meshStandardMaterial color={palette.surface} />
          </mesh>
        ))}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 0.08, 10]} />
          <meshStandardMaterial color={palette.surface} />
        </mesh>
      </group>
    </group>
  );
}

/** City bike with a phone mount on the stem. Wheels are exposed for spinning. */
export function Bicycle({ wheels }: { wheels: [RefObject<Group | null>, RefObject<Group | null>] }) {
  const b = BIKE;
  const grip = b.gripHalfWidth;
  return (
    <group>
      <Wheel hub={b.rearHub} spin={wheels[0]} />
      <Wheel hub={b.frontHub} spin={wheels[1]} />
      <Tube a={b.bottomBracket} b={b.seatTop} r={0.018} />
      <Tube a={b.seatTop} b={b.headTop} r={0.018} />
      <Tube a={b.bottomBracket} b={b.headBottom} r={0.022} />
      <Tube a={b.headBottom} b={b.headTop} r={0.024} />
      <Tube a={b.headBottom} b={b.frontHub} r={0.014} />
      {[-0.05, 0.05].map((z) => (
        <group key={z}>
          <Tube a={side(b.bottomBracket, z)} b={side(b.rearHub, z)} r={0.011} />
          <Tube a={side(b.seatTop, z * 0.4)} b={side(b.rearHub, z)} r={0.011} />
        </group>
      ))}
      <Tube a={b.headTop} b={b.stemTop} r={0.016} />
      <Tube a={[b.stemTop[0], b.stemTop[1], -grip]} b={[b.stemTop[0], b.stemTop[1], grip]} r={0.012} />
      {/* seat post + saddle */}
      <Tube a={b.seatTop} b={[-0.24, 0.94, 0]} r={0.013} />
      <mesh position={[-0.23, 0.955, 0]}>
        <boxGeometry args={[0.26, 0.04, 0.13]} />
        <meshStandardMaterial color={palette.surfaceDark} roughness={0.8} />
      </mesh>
      {/* phone mount */}
      <mesh position={[0.41, 1.035, 0]}>
        <boxGeometry args={[0.06, 0.03, 0.05]} />
        <meshStandardMaterial color={palette.surfaceDark} />
      </mesh>
      {/* crank */}
      <mesh position={b.bottomBracket} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.09, 0.09, 0.015, 18]} />
        <meshStandardMaterial color={palette.surfaceDark} />
      </mesh>
    </group>
  );
}

/** Rider without head (the head is its own twin, it gets to look around). */
export function RiderBody() {
  const r = RIDER;
  const grip = BIKE.gripHalfWidth - 0.04;
  return (
    <group>
      <Limb a={r.hip} b={r.shoulder} r={0.1} />
      <Limb a={[0.14, 1.44, 0]} b={[0.16, 1.52, 0]} r={0.05} />
      {[-1, 1].map((s) => (
        <group key={s}>
          {/* arm: shoulder → elbow → hand on grip */}
          <Limb a={[0.1, 1.4, 0.17 * s]} b={[0.27, 1.2, 0.24 * s]} r={0.04} />
          <Limb a={[0.27, 1.2, 0.24 * s]} b={[0.4, 1.01, grip * s]} r={0.035} />
          {/* leg: hip → knee → pedal */}
          <Limb a={[-0.2, 0.98, 0.1 * s]} b={[0.06, 0.62, 0.13 * s]} r={0.06} />
          <Limb a={[0.06, 0.62, 0.13 * s]} b={[-0.05 + 0.08 * s, 0.24 - 0.06 * s, 0.14 * s]} r={0.045} />
        </group>
      ))}
    </group>
  );
}

/** Low-poly head facing +x, centred at the origin. */
export function Head() {
  const r = RIDER.headRadius;
  return (
    <group>
      <mesh>
        <icosahedronGeometry args={[r, 1]} />
        <meshStandardMaterial color={palette.surface} roughness={0.7} flatShading />
      </mesh>
      {/* nose */}
      <mesh position={[r * 0.98, -0.01, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[0.022, 0.05, 4]} />
        <meshStandardMaterial color={palette.surface} flatShading />
      </mesh>
      {/* helmet */}
      <mesh position={[-0.01, 0.025, 0]} scale={[1.12, 0.9, 1.05]}>
        <sphereGeometry args={[r * 1.08, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={palette.surfaceDark} roughness={0.5} flatShading />
      </mesh>
    </group>
  );
}

/** Road with lane dashes; dashes scroll with the distance ridden. */
export function Road({ distance }: { distance: () => number }) {
  const dashes = useRef<Group>(null);
  const SPACING = 1.6;
  useFrame(() => {
    if (dashes.current) dashes.current.position.x = -(distance() % SPACING);
  });
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[2, 0, 0]}>
        <planeGeometry args={[34, 3.2]} />
        <meshStandardMaterial color={palette.ground} roughness={1} />
      </mesh>
      <group ref={dashes}>
        {Array.from({ length: 22 }, (_, i) => (
          <mesh key={i} position={[-14 + i * SPACING, 0.002, -0.55]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.7, 0.08]} />
            <meshStandardMaterial color={palette.gridMajor} />
          </mesh>
        ))}
      </group>
      {/* bike lane edge */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[2, 0.002, 0.9]}>
        <planeGeometry args={[34, 0.05]} />
        <meshStandardMaterial color={palette.gridMajor} />
      </mesh>
    </group>
  );
}

/** Traffic light ahead, green: what PrioBike predicts. */
export function TrafficLight() {
  return (
    <group position={[6, 0, 1.9]}>
      <mesh position={[0, 1.6, 0]}>
        <cylinderGeometry args={[0.05, 0.06, 3.2, 8]} />
        <meshStandardMaterial color={palette.surfaceDark} />
      </mesh>
      <mesh position={[0, 3.25, 0]}>
        <boxGeometry args={[0.28, 0.78, 0.26]} />
        <meshStandardMaterial color={palette.ground} />
      </mesh>
      {[
        [3.48, "#3a2420"],
        [3.25, "#3a3220"],
        [3.02, palette.success],
      ].map(([y, color]) => (
        <mesh key={String(y)} position={[-0.14, Number(y), 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.07, 0.07, 0.02, 14]} />
          <meshBasicMaterial color={String(color)} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/** Fades every material in its subtree with `opacity()` (for scenery that is not twinned). */
export function Fading({ opacity, children }: { opacity: () => number; children: ReactNode }) {
  const group = useRef<Group>(null);
  const materials = useRef<Material[]>([]);
  useLayoutEffect(() => {
    const found: Material[] = [];
    group.current?.traverse((o) => {
      const m = (o as Mesh).material;
      if (!m) return;
      for (const mat of Array.isArray(m) ? m : [m]) {
        mat.transparent = true;
        found.push(mat);
      }
    });
    materials.current = found;
  }, []);
  useFrame(() => {
    const o = opacity();
    if (group.current) group.current.visible = o > 0.001;
    setOpacity(materials.current, o);
  });
  return <group ref={group}>{children}</group>;
}
