import { RoundedBox } from "@react-three/drei";
import { Dimension } from "../annotations/Dimension";
import { Label } from "../annotations/Label";
import { palette } from "../palette";
import { Twin } from "../scan/Twin";
import { useChapterReveal } from "./useChapterReveal";

// Stage 2 stand-ins at the scale of the real scenes, to tune camera and scan.
// Each chapter replaces its placeholder with the real scene in stages 3-6.

const Surface = () => <meshStandardMaterial color={palette.surface} roughness={0.75} metalness={0.05} />;

export function PhonePlaceholder() {
  const reveal = useChapterReveal(0);
  return (
    <group>
      <Twin reveal={reveal}>
        <RoundedBox args={[0.5, 1, 0.06]} radius={0.05} smoothness={3}>
          <Surface />
        </RoundedBox>
        <mesh position={[0, 0, 0.031]}>
          <planeGeometry args={[0.44, 0.9]} />
          <meshStandardMaterial color={palette.background} roughness={0.3} />
        </mesh>
      </Twin>
      <Dimension
        from={[-0.25, -0.58, 0]}
        to={[0.25, -0.58, 0]}
        tick={[0, 1, 0]}
        label="71 mm"
        reveal={reveal}
      />
      <Label position={[0.3, 0.4, 0]} reveal={reveal}>
        x 0.000 · y 0.000 · z 0.000
      </Label>
    </group>
  );
}

export function BikePlaceholder() {
  const reveal = useChapterReveal(1);
  return (
    <group position={[0, 0.35, 0]}>
      <Twin reveal={reveal} direction={[1, 0, 0]}>
        {[-0.55, 0.55].map((x) => (
          <mesh key={x} position={[x, 0, 0]}>
            <torusGeometry args={[0.34, 0.025, 8, 32]} />
            <Surface />
          </mesh>
        ))}
        <mesh position={[0, 0.3, 0]} rotation={[0, 0, 0.2]}>
          <boxGeometry args={[1.1, 0.05, 0.05]} />
          <Surface />
        </mesh>
        <mesh position={[0.45, 0.55, 0]}>
          <boxGeometry args={[0.05, 0.5, 0.05]} />
          <Surface />
        </mesh>
        <mesh position={[0, 1.2, 0]}>
          <capsuleGeometry args={[0.18, 0.7, 4, 12]} />
          <Surface />
        </mesh>
      </Twin>
      <Label position={[0.55, 0.85, 0]} reveal={reveal}>
        PHONE · HANDLEBAR MOUNT
      </Label>
    </group>
  );
}

export function WindPlaceholder() {
  const reveal = useChapterReveal(2);
  const turbines: [number, number][] = [
    [-14, -6],
    [0, 4],
    [14, -4],
  ];
  return (
    <group>
      <Twin reveal={reveal}>
        {turbines.map(([x, z]) => (
          <group key={`${x}:${z}`} position={[x, 0, z]}>
            <mesh position={[0, 6, 0]}>
              <cylinderGeometry args={[0.25, 0.45, 12, 10]} />
              <Surface />
            </mesh>
            <mesh position={[0, 12.2, 0.4]}>
              <boxGeometry args={[0.7, 0.7, 1.6]} />
              <Surface />
            </mesh>
            {[0, 1, 2].map((i) => (
              <mesh key={i} position={[0, 12.2, 1.25]} rotation={[0, 0, (i * Math.PI * 2) / 3]}>
                <boxGeometry args={[0.35, 9, 0.08]} />
                <Surface />
              </mesh>
            ))}
          </group>
        ))}
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[60, 30, 1, 1]} />
          <meshStandardMaterial color={palette.ground} roughness={1} />
        </mesh>
      </Twin>
      <Dimension from={[18, 0, 0]} to={[18, 12.2, 0]} tick={[1, 0, 0]} label="HUB 120 m" reveal={reveal} />
    </group>
  );
}

export function GlobePlaceholder() {
  const reveal = useChapterReveal(3);
  return (
    <group>
      <Twin reveal={reveal} direction={[0.4, 1, 0.2]} edgeAngle={10}>
        <mesh>
          <icosahedronGeometry args={[50, 3]} />
          <meshStandardMaterial color={palette.surface} roughness={0.9} flatShading />
        </mesh>
      </Twin>
      <Label position={[52, 30, 0]} reveal={reveal}>
        16 REGIONS · 2–3 AZ EACH
      </Label>
    </group>
  );
}
