import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { BufferGeometry, Float32BufferAttribute, type Group, PlaneGeometry } from "three";
import { smoothstep } from "../../../story/progress";
import { storyNow } from "../../../story/store";
import { Label } from "../../annotations/Label";
import { palette } from "../../palette";
import { M } from "../bike/rig";
import { GLOBE_CENTRE } from "../cloud/earth";
import { ALSTER, CENTRE, cityNames, ELBE, fieldLines, landPoint, RADIUS, streetNetwork } from "./geo";

const names = () => ({ value: 0.85 + 0.15 * cityNames(storyNow().progress), exiting: false });

function lines(positions: Float32Array): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(positions, 3));
  return g;
}

/** A flat rectangle in land coordinates, bent onto the sphere. */
function drapedRect(x0: number, x1: number, z0: number, z1: number, segX: number, segZ: number) {
  const g = new PlaneGeometry(1, 1, segX, segZ);
  const pos = g.getAttribute("position");
  const p = landPoint(0, 0);
  for (let i = 0; i < pos.count; i++) {
    const x = x0 + (pos.getX(i) + 0.5) * (x1 - x0);
    const z = z0 + (0.5 - pos.getY(i)) * (z1 - z0);
    landPoint(x, z, 0.3, p);
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  g.computeVertexNormals();
  return g;
}

const tuple = (x: number, z: number, h: number): [number, number, number] => {
  const p = landPoint(x, z, h);
  return [p.x, p.y, p.z];
};

/**
 * Hamburg as a street network on the curved land: ring roads, arterials,
 * local streets, the Alster and the Elbe, and field boundaries out by the
 * wind farm. All of it is lines; the distance fog decides how much you see.
 */
export function City() {
  const net = useMemo(() => {
    const n = streetNetwork();
    return { major: lines(n.major), minor: lines(n.minor), fields: lines(fieldLines()) };
  }, []);
  const water = useMemo(
    () => ({
      alster: drapedRect(ALSTER.x0, ALSTER.x1, ALSTER.z0, ALSTER.z1, 4, 4),
      elbe: drapedRect(-7000, 7000, ELBE.z0, ELBE.z1, 120, 2),
    }),
    [],
  );

  // from orbit the streets would only be a smudge on the globe: fade them out
  const map = useRef<Group>(null);
  useFrame(({ camera }) => {
    if (!map.current) return;
    const altitude = camera.position.distanceTo(GLOBE_CENTRE) / M - RADIUS;
    map.current.visible = smoothstep(8000, 20000, altitude) < 1;
  });

  return (
    <group>
      {/* the ground: the whole land sphere, which becomes the globe in chapter 4 */}
      <mesh position={[0, -RADIUS, 0]}>
        <sphereGeometry args={[RADIUS, 256, 192]} />
        <meshStandardMaterial color={palette.background} roughness={1} />
      </mesh>
      <group ref={map}>
        <mesh geometry={water.alster}>
          <meshStandardMaterial color={palette.water} roughness={0.3} />
        </mesh>
        <mesh geometry={water.elbe}>
          <meshStandardMaterial color={palette.water} roughness={0.3} />
        </mesh>

        <lineSegments geometry={net.minor}>
          <lineBasicMaterial color={palette.wire} transparent opacity={0.3} />
        </lineSegments>
        <lineSegments geometry={net.major}>
          <lineBasicMaterial color={palette.wire} transparent opacity={0.8} />
        </lineSegments>
        <lineSegments geometry={net.fields}>
          <lineBasicMaterial color={palette.gridMajor} transparent opacity={0.7} />
        </lineSegments>
      </group>

      <Label position={tuple(CENTRE.x, CENTRE.z, 220)} reveal={names}>
        HAMBURG · 53.55° N 9.99° E
      </Label>
      <Label position={tuple(ALSTER.x0, ALSTER.z0, 30)} reveal={names} align="right">
        ALSTER
      </Label>
      <Label position={tuple(-900, ELBE.z0 + 110, 30)} reveal={names} align="right">
        ELBE
      </Label>
    </group>
  );
}
