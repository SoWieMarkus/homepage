import { useFrame } from "@react-three/fiber";
import { type ReactNode, type RefObject, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  CatmullRomCurve3,
  DoubleSide,
  type Group,
  InstancedMesh,
  type Material,
  Matrix4,
  type Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  TubeGeometry,
  Vector3,
} from "three";
import { setOpacity } from "../../mutate";
import { palette } from "../../palette";
import { BIKE } from "./rig";

type V3 = readonly [number, number, number];
const UP = new Vector3(0, 1, 0);
const DARK = "#2b3d48";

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

const side = (p: V3, z: number): V3 => [p[0], p[1], z];

/** A bent tube through the given points (metres), e.g. the drop bar. */
function Bent({ points, r }: { points: V3[]; r: number }) {
  const geometry = useMemo(
    () => new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p))), 24, r, 8, false),
    [points, r],
  );
  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial color={palette.surface} roughness={0.5} metalness={0.25} />
    </mesh>
  );
}

/** 700c wheel: thin tyre, deep rim, bladed spokes. */
function Wheel({ hub, spin }: { hub: V3; spin: RefObject<Group | null> }) {
  const r = BIKE.wheelRadius;
  return (
    <group position={hub}>
      <group ref={spin}>
        <mesh>
          <torusGeometry args={[r - 0.012, 0.012, 8, 48]} />
          <meshStandardMaterial color={DARK} roughness={0.95} />
        </mesh>
        <mesh>
          <ringGeometry args={[r - 0.075, r - 0.022, 48, 1]} />
          <meshStandardMaterial color={palette.surface} roughness={0.45} metalness={0.3} side={DoubleSide} />
        </mesh>
        {Array.from({ length: 10 }, (_, i) => (
          <mesh key={i} rotation={[0, 0, (i * Math.PI) / 10]}>
            <boxGeometry args={[0.004, (r - 0.07) * 2, 0.006]} />
            <meshStandardMaterial color={palette.surfaceDark} />
          </mesh>
        ))}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.022, 0.022, 0.1, 12]} />
          <meshStandardMaterial color={palette.surface} />
        </mesh>
      </group>
    </group>
  );
}

/** Cranks, chainring and pedals; turns with `crank()` (radians), pedals stay level. */
function Crankset({ crank }: { crank: () => number }) {
  const arms = useRef<Group>(null);
  const pedals = useRef<(Group | null)[]>([]);
  useFrame(() => {
    const a = crank();
    if (arms.current) arms.current.rotation.z = a;
    for (const p of pedals.current) if (p) p.rotation.z = -a;
  });
  const L = BIKE.crankLength;
  return (
    <group position={BIKE.bottomBracket} ref={arms}>
      <mesh position={[0, 0, 0.07]}>
        <torusGeometry args={[0.1, 0.007, 6, 36]} />
        <meshStandardMaterial color={palette.surfaceDark} metalness={0.4} roughness={0.4} />
      </mesh>
      {[1, -1].map((s, i) => (
        <group key={s} rotation={[0, 0, s === 1 ? 0 : Math.PI]}>
          <mesh position={[L / 2, 0, 0.085 * s]}>
            <boxGeometry args={[L, 0.022, 0.012]} />
            <meshStandardMaterial color={palette.surfaceDark} metalness={0.4} />
          </mesh>
          <group
            position={[L, 0, 0.105 * s]}
            ref={(el) => {
              pedals.current[i] = el;
            }}
          >
            <mesh>
              <boxGeometry args={[0.09, 0.016, 0.075]} />
              <meshStandardMaterial color={DARK} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}

/** One half of the drop bar: from the stem along the tops, over the hoods, down into the drops. */
function barSide(s: number): V3[] {
  const { halfWidth: w, hoods, drop } = BIKE.bar;
  const [x, y] = BIKE.stemTop;
  return [
    [x, y, 0],
    [x + 0.01, y, s * w * 0.6],
    [x + 0.04, y + 0.005, s * w],
    [hoods, y + 0.015, s * w],
    [hoods + 0.05, y - 0.04, s * w * 1.02],
    [hoods + 0.02, y - drop, s * w * 1.04],
    [hoods - 0.08, y - drop - 0.005, s * w * 1.04],
  ];
}
const BARS = [barSide(1), barSide(-1)] as const;

/** Low-poly road bike with a phone mount on the stem. Wheels and cranks are exposed for riding. */
export function RoadBike({
  wheels,
  crank,
}: {
  wheels: [RefObject<Group | null>, RefObject<Group | null>];
  crank: () => number;
}) {
  const b = BIKE;
  const chainTop: [V3, V3] = [
    [b.bottomBracket[0], b.bottomBracket[1] + 0.1, 0.07],
    [b.rearHub[0], b.rearHub[1] + 0.05, 0.07],
  ];
  const chainBottom: [V3, V3] = [
    [b.bottomBracket[0], b.bottomBracket[1] - 0.1, 0.07],
    [b.rearHub[0], b.rearHub[1] - 0.05, 0.07],
  ];
  return (
    <group>
      <Wheel hub={b.rearHub} spin={wheels[0]} />
      <Wheel hub={b.frontHub} spin={wheels[1]} />
      {/* frame */}
      <Tube a={b.bottomBracket} b={b.headBottom} r={0.024} />
      <Tube a={b.seatTop} b={b.headTop} r={0.018} />
      <Tube a={b.bottomBracket} b={b.seatTop} r={0.019} />
      <Tube a={b.headBottom} b={b.headTop} r={0.025} />
      {[-0.055, 0.055].map((z) => (
        <group key={z}>
          <Tube a={side(b.bottomBracket, z * 0.6)} b={side(b.rearHub, z)} r={0.011} />
          <Tube a={side(b.seatTop, z * 0.3)} b={side(b.rearHub, z)} r={0.009} />
          {/* fork blades with a little rake */}
          <Tube a={side(b.headBottom, z * 0.5)} b={[0.48, 0.47, z]} r={0.013} />
          <Tube a={[0.48, 0.47, z]} b={side(b.frontHub, z)} r={0.01} />
        </group>
      ))}
      {/* stem, drop bar, brake hoods */}
      <Tube a={b.headTop} b={b.stemTop} r={0.016} />
      <Bent points={BARS[0]} r={0.012} />
      <Bent points={BARS[1]} r={0.012} />
      {[1, -1].map((s) => (
        <mesh key={s} position={[b.bar.hoods + 0.015, b.stemTop[1] + 0.03, s * b.bar.halfWidth]}>
          <boxGeometry args={[0.07, 0.035, 0.025]} />
          <meshStandardMaterial color={DARK} roughness={0.8} />
        </mesh>
      ))}
      {/* seat post and a narrow saddle */}
      <Tube a={b.seatTop} b={[b.saddle[0] + 0.01, b.saddle[1] - 0.02, 0]} r={0.013} />
      <mesh position={b.saddle}>
        <boxGeometry args={[0.2, 0.025, 0.12]} />
        <meshStandardMaterial color={DARK} roughness={0.8} />
      </mesh>
      <mesh position={[b.saddle[0] + 0.12, b.saddle[1] - 0.004, 0]}>
        <boxGeometry args={[0.1, 0.02, 0.05]} />
        <meshStandardMaterial color={DARK} roughness={0.8} />
      </mesh>
      {/* phone mount on the stem */}
      <mesh position={[0.42, 1.03, 0]}>
        <boxGeometry args={[0.05, 0.05, 0.04]} />
        <meshStandardMaterial color={DARK} />
      </mesh>
      {/* cassette and chain */}
      <mesh position={[b.rearHub[0], b.rearHub[1], 0.07]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 0.02, 14]} />
        <meshStandardMaterial color={palette.surfaceDark} metalness={0.4} />
      </mesh>
      <Tube a={chainTop[0]} b={chainTop[1]} r={0.004} color={palette.surfaceDark} />
      <Tube a={chainBottom[0]} b={chainBottom[1]} r={0.004} color={palette.surfaceDark} />
      <Crankset crank={crank} />
    </group>
  );
}

const DASH_SPACING = 1.6;
const DASH_COUNT = 110;
/** The road reaches well past the traffic light ahead (metres along x). */
const ROAD = { from: -16, to: 160 } as const;

function createDashes(): InstancedMesh {
  const mesh = new InstancedMesh(
    new PlaneGeometry(0.7, 0.08).rotateX(-Math.PI / 2),
    new MeshStandardMaterial({ color: palette.gridMajor }),
    DASH_COUNT,
  );
  const m = new Matrix4();
  for (let i = 0; i < DASH_COUNT; i++) {
    mesh.setMatrixAt(i, m.makeTranslation(ROAD.from + i * DASH_SPACING, 0.002, -0.55));
  }
  mesh.raycast = () => {};
  return mesh;
}

/** Street with lane dashes running far ahead; dashes scroll with the distance ridden. */
export function Road({ distance }: { distance: () => number }) {
  const [dashes] = useState(createDashes);
  const moving = useRef<Group>(null);
  useFrame(() => {
    if (moving.current) moving.current.position.x = -(distance() % DASH_SPACING);
  });
  const mid = (ROAD.from + ROAD.to) / 2;
  const length = ROAD.to - ROAD.from;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[mid, 0, 0]}>
        <planeGeometry args={[length, 3.2]} />
        <meshStandardMaterial color={palette.ground} roughness={1} />
      </mesh>
      <group ref={moving}>
        <primitive object={dashes} />
      </group>
      {/* bike lane edge, and the pavement on the right */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[mid, 0.002, 0.9]}>
        <planeGeometry args={[length, 0.05]} />
        <meshStandardMaterial color={palette.gridMajor} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[mid, 0.06, 2.3]}>
        <planeGeometry args={[length, 1.4]} />
        <meshStandardMaterial color="#13293a" roughness={1} />
      </mesh>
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
