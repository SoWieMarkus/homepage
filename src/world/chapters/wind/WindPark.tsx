import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { type Group, Vector3 } from "three";
import { storyNow } from "../../../story/store";
import { Dimension } from "../../annotations/Dimension";
import { Label } from "../../annotations/Label";
import { palette } from "../../palette";
import { SOLID } from "../../scan/scanMaterial";
import { Twin } from "../../scan/Twin";
import {
  landPoint,
  landUpright,
  PARK,
  parkPresence,
  rotorRpm,
  TURBINE,
  turbinePositions,
  windSpeed,
} from "./geo";
import { useTurbinePanel } from "./panel";

const solid = () => SOLID;
const TURBINES = turbinePositions();
const TOP = landPoint(PARK.x, PARK.z, TURBINE.hub + TURBINE.rotor + 60);
const tuple = (v: Vector3): [number, number, number] => [v.x, v.y, v.z];
const annotations = () => ({ value: 0.85 + 0.15 * parkPresence(storyNow().progress), exiting: false });

/** Blade: tapered, root at the hub, pointing up (metres). */
function Blade({ angle }: { angle: number }) {
  const r = TURBINE.rotor;
  return (
    <group rotation={[angle, 0, 0]}>
      <mesh position={[0, r / 2 + 1.5, 0]}>
        <cylinderGeometry args={[0.35, 1.6, r, 6, 1]} />
        <meshStandardMaterial color={palette.surface} roughness={0.6} flatShading />
      </mesh>
    </group>
  );
}

/** One turbine standing upright on the curved land, facing west (−x). */
function Turbine({ index, x, z }: { index: number; x: number; z: number }) {
  const rotor = useRef<Group>(null);
  const hub = TURBINE.hub;

  useFrame(({ clock }, dt) => {
    if (!rotor.current) return;
    const rpm = rotorRpm(windSpeed(clock.elapsedTime, index));
    rotor.current.rotation.x += (dt * rpm * Math.PI * 2) / 60;
  });

  const { onOver, onOut } = useTurbinePanel(index);

  return (
    <group
      position={landPoint(x, z)}
      quaternion={landUpright(x, z)}
      onPointerOver={onOver}
      onPointerOut={onOut}
    >
      <mesh position={[0, hub / 2, 0]}>
        <cylinderGeometry args={[1.8, 3.2, hub, 12, 1]} />
        <meshStandardMaterial color={palette.surface} roughness={0.7} />
      </mesh>
      <mesh position={[1.5, hub + 1.5, 0]}>
        <boxGeometry args={[11, 4, 4]} />
        <meshStandardMaterial color={palette.surface} roughness={0.6} />
      </mesh>
      <group ref={rotor} position={[-4.8, hub + 1.5, 0]} rotation={[index * 0.7, 0, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <coneGeometry args={[2.1, 4, 10]} />
          <meshStandardMaterial color={palette.surface} roughness={0.5} />
        </mesh>
        {[0, 1, 2].map((i) => (
          <Blade key={i} angle={(i * Math.PI * 2) / 3} />
        ))}
      </group>
      {/* invisible hit volume: easier to hover than thin blades */}
      <mesh position={[0, hub / 2 + 10, 0]} userData={{ scanSkip: true }}>
        <cylinderGeometry args={[TURBINE.rotor * 0.6, TURBINE.rotor * 0.6, hub + TURBINE.rotor, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

/** The wind farm: nine turbines, spinning with simulated wind, hover for live data. */
export function WindPark() {
  const turbines = TURBINES;
  const first = turbines[0] ?? [PARK.x, PARK.z];
  const top = TOP;

  return (
    <group>
      <Twin state={solid} showPlane={false} edgeAngle={35}>
        {turbines.map(([x, z], i) => (
          <Turbine key={`${x}:${z}`} index={i} x={x} z={z} />
        ))}
      </Twin>
      <Label position={tuple(top)} reveal={annotations}>
        {`WINDPARK · 9 × ${TURBINE.ratedMW} MW · HOVER A TURBINE`}
      </Label>
      <Dimension
        from={tuple(landPoint(first[0] + 40, first[1], 0))}
        to={tuple(landPoint(first[0] + 40, first[1], TURBINE.hub))}
        tick={[1, 0, 0]}
        label={`HUB ${TURBINE.hub} m`}
        reveal={annotations}
      />
    </group>
  );
}
