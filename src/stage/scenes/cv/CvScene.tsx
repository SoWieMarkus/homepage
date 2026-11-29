import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import { AdditiveBlending, type Points, Vector3 } from "three";
import { AMBIENT } from "../../ambient";
import { mulberry32 } from "../../lib/random";
import { shell } from "../../morph/sample";
import { type CameraPose, useScene } from "../../registry";
import { sceneIndex } from "../../scenes";

const STARS = 2600;
const UP = new Vector3(0, 1, 0);
/** From the middle of the star shell, so no star is ever close enough to show as a square. */
const camera = (): CameraPose => ({ position: [0, 0, 1], target: [0, 0, 0], fov: 55, frame: [0.5, 0.5] });
/** The same stars every time, so the morph lands exactly on them. */
const stars = (n: number) => shell(n, 10, 24, mulberry32(9));

/** Behind the CV: a calm field of points, what the globe dissolves into. */
export function CvScene() {
  const positions = useMemo(() => stars(STARS), []);
  const spin = useRef<Points>(null);
  // the stars turn slowly; the morph lands where they are right now
  const [cloud] = useState(() => (n: number) => {
    const out = stars(n);
    const angle = spin.current?.rotation.y ?? 0;
    const v = new Vector3();
    for (let i = 0; i < n; i++)
      v.fromArray(out, i * 3)
        .applyAxisAngle(UP, angle)
        .toArray(out, i * 3);
    return out;
  });
  const root = useScene(sceneIndex("cv"), { camera, cloud });
  useFrame((_, dt) => {
    if (spin.current) spin.current.rotation.y += dt * 0.01;
  });
  return (
    <group ref={root}>
      <points ref={spin}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          color={AMBIENT.cv.points}
          size={0.07}
          sizeAttenuation
          transparent
          opacity={0.55}
          depthWrite={false}
          blending={AdditiveBlending}
        />
      </points>
    </group>
  );
}
