import { useMemo } from "react";
import { BoxGeometry, type BufferGeometry, PlaneGeometry } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { storyNow } from "../../../story/store";
import { Label } from "../../annotations/Label";
import { palette } from "../../palette";
import { Twin } from "../../scan/Twin";
import { ALSTER, CITY, cityLayout, cityNames, cityState, ELBE, PARK } from "./geo";

const state = () => cityState(storyNow().progress);
const names = () => ({ value: 0.85 + 0.15 * cityNames(storyNow().progress), exiting: false });

/** All buildings as one merged mesh: one draw call, one set of twin edges. */
function buildCity(): BufferGeometry {
  const boxes = cityLayout().map((b) => {
    const g = new BoxGeometry(b.w, b.h, b.d);
    g.translate(b.x, b.h / 2, b.z);
    return g;
  });
  const merged = mergeGeometries(boxes);
  for (const g of boxes) g.dispose();
  if (!merged) throw new Error("city geometry failed to merge");
  return merged;
}

/** Fields around the wind farm, merged into one flat mesh. */
function buildFields(): BufferGeometry {
  const parts: BufferGeometry[] = [];
  for (let i = -6; i <= 6; i++) {
    for (let j = -5; j <= 5; j++) {
      if ((i * 7 + j * 3) % 4 === 0) continue;
      const g = new PlaneGeometry(380, 300);
      g.rotateX(-Math.PI / 2);
      g.translate(PARK.x + i * 400, 0, PARK.z + j * 320);
      parts.push(g);
    }
  }
  const merged = mergeGeometries(parts);
  for (const g of parts) g.dispose();
  if (!merged) throw new Error("field geometry failed to merge");
  return merged;
}

/**
 * Hamburg, stylised: a street grid around the cyclist, the Alster and the Elbe,
 * the countryside and a road out to the wind farm. In land space (metres).
 */
export function City() {
  const city = useMemo(() => buildCity(), []);
  const fields = useMemo(() => buildFields(), []);
  const alsterW = ALSTER.x1 - ALSTER.x0;
  const alsterD = ALSTER.z1 - ALSTER.z0;

  return (
    <group>
      {/* ground: large enough that the fog hides its edges */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[3000, -0.3, -1000]}>
        <planeGeometry args={[40000, 40000]} />
        <meshStandardMaterial color={palette.background} roughness={1} />
      </mesh>
      <mesh geometry={fields} position={[0, -0.2, 0]}>
        <meshStandardMaterial color={palette.ground} roughness={1} />
      </mesh>
      {/* road out of town to the wind farm */}
      <mesh
        rotation={[-Math.PI / 2, 0, Math.atan2(-PARK.z, PARK.x)]}
        position={[PARK.x / 2 + 400, -0.1, PARK.z / 2]}
      >
        <planeGeometry args={[Math.hypot(PARK.x, PARK.z) - 800, 14]} />
        <meshStandardMaterial color={palette.gridMajor} roughness={1} />
      </mesh>
      {/* water */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[(ALSTER.x0 + ALSTER.x1) / 2, -0.15, (ALSTER.z0 + ALSTER.z1) / 2]}
      >
        <planeGeometry args={[alsterW, alsterD]} />
        <meshStandardMaterial color={palette.water} roughness={0.3} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.15, (ELBE.z0 + ELBE.z1) / 2]}>
        <planeGeometry args={[CITY.half * 6, ELBE.z1 - ELBE.z0]} />
        <meshStandardMaterial color={palette.water} roughness={0.3} />
      </mesh>

      <Twin state={state} direction={[-1, 0, 0]} showPlane={false} edgeAngle={30}>
        <mesh geometry={city}>
          <meshStandardMaterial color={palette.surfaceDark} roughness={0.9} />
        </mesh>
      </Twin>

      <Label position={[0, 120, 0]} reveal={names}>
        HAMBURG · 53.55° N 9.99° E
      </Label>
      <Label position={[ALSTER.x0, 20, ALSTER.z0]} reveal={names} align="right">
        ALSTER
      </Label>
      <Label position={[-400, 20, ELBE.z0 + 100]} reveal={names} align="right">
        ELBE
      </Label>
    </group>
  );
}
