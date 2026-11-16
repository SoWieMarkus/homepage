import { Label } from "../annotations/Label";
import { palette } from "../palette";
import { fromReveal } from "../scan/scanMaterial";
import { Twin } from "../scan/Twin";
import { useChapterReveal } from "./useChapterReveal";

// Stage 2 stand-ins at the scale of the real scenes, to tune camera and scan.
// Each chapter replaces its placeholder with the real scene in stages 5-6.

export function GlobePlaceholder() {
  const reveal = useChapterReveal(3);
  return (
    <group>
      <Twin state={() => fromReveal(reveal())} direction={[0.4, 1, 0.2]} edgeAngle={10}>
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
