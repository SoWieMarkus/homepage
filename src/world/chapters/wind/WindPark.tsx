import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { type Group, Vector3 } from "three";
import { storyNow } from "../../../story/store";
import { Dimension } from "../../annotations/Dimension";
import { Label } from "../../annotations/Label";
import { palette } from "../../palette";
import { Twin } from "../../scan/Twin";
import {
  landPoint,
  landUpright,
  PARK,
  RADIUS,
  parkPresence,
  rotorRpm,
  TURBINE,
  turbinePositions,
  windSpeed,
} from "./geo";
import { M } from "../bike/rig";
import { GLOBE_CENTRE } from "../cloud/earth";
import { T as T_CLOUD } from "../cloud/timing";
import { terrainHeight } from "./countryside";
import { LANDSCAPE_CEILING } from "./Landscape";
import { builtProgress, restAngle, turbineState } from "./morph";
import { bladeGeometry, TURBINE_MODEL } from "./turbine";
import { useTurbinePanel } from "./panel";

const turbines = () => turbineState(storyNow().progress);
const TURBINES = turbinePositions();
const TOP = landPoint(PARK.x, PARK.z, terrainHeight(PARK.x, PARK.z) + TURBINE.hub + TURBINE.rotor + 60);
const tuple = (v: Vector3): [number, number, number] => [v.x, v.y, v.z];
const annotations = () => ({ value: 0.85 + 0.15 * parkPresence(storyNow().progress), exiting: false });

const THIRD = (Math.PI * 2) / 3;

/** Ease a rotor angle towards the nearest angle that looks like `rest`. */
function towardsRest(angle: number, rest: number, dt: number): number {
  const target = rest + Math.round((angle - rest) / THIRD) * THIRD;
  return angle + (target - angle) * (1 - Math.exp(-dt * 4));
}

/** One blade geometry, shared by all 27 blades. */
const BLADE = bladeGeometry();

/** Blade: lofted airfoil from the root at the hub, pointing up (metres). */
function Blade({ angle }: { angle: number }) {
  return (
    <mesh geometry={BLADE} rotation={[angle, 0, 0]}>
      <meshStandardMaterial color={palette.surface} roughness={0.5} />
    </mesh>
  );
}

/** One turbine standing upright on the hills, rotor facing west (−x). */
function Turbine({ index, x, z }: { index: number; x: number; z: number }) {
  const rotor = useRef<Group>(null);
  const m = TURBINE_MODEL;
  const hub = TURBINE.hub;

  useFrame(({ clock }, dt) => {
    if (!rotor.current) return;
    const p = storyNow().progress;
    // hold still at the pose the points land on until the twin is complete
    if (builtProgress(p) < 1) {
      rotor.current.rotation.x = restAngle(index);
      return;
    }
    // before dissolving, swing to the rest pose again (blades repeat every 120°)
    if (p > T_CLOUD.dissolve[0] - 0.03) {
      rotor.current.rotation.x = towardsRest(rotor.current.rotation.x, restAngle(index), dt);
      return;
    }
    const rpm = rotorRpm(windSpeed(clock.elapsedTime, index));
    rotor.current.rotation.x += (dt * rpm * Math.PI * 2) / 60;
  });

  const { onOver, onOut } = useTurbinePanel(index);

  return (
    <group
      position={landPoint(x, z, terrainHeight(x, z))}
      quaternion={landUpright(x, z)}
      onPointerOver={onOver}
      onPointerOut={onOut}
    >
      {/* foundation, slightly sunk into the slope */}
      <mesh position={[0, -0.6, 0]}>
        <cylinderGeometry args={[5, 5.5, 2, 16]} />
        <meshStandardMaterial color={palette.surfaceDark} roughness={0.9} />
      </mesh>
      <mesh position={[0, hub / 2, 0]}>
        <cylinderGeometry args={[m.tower.top, m.tower.bottom, hub, 24, 1]} />
        <meshStandardMaterial color={palette.surface} roughness={0.6} />
      </mesh>
      <RoundedBox
        args={[m.nacelle.length, m.nacelle.height, m.nacelle.width]}
        radius={1.3}
        smoothness={3}
        position={[m.nacelle.x, m.axis, 0]}
      >
        <meshStandardMaterial color={palette.surface} roughness={0.5} />
      </RoundedBox>
      <group ref={rotor} position={[m.rotorX, m.axis, 0]} rotation={[restAngle(index), 0, 0]}>
        {/* spinner: the rounded nose in front of the hub */}
        <mesh rotation={[0, 0, Math.PI / 2]} position={[-m.spinner.length / 2, 0, 0]}>
          <coneGeometry args={[m.spinner.radius, m.spinner.length, 16]} />
          <meshStandardMaterial color={palette.surface} roughness={0.4} />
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

/**
 * The wind farm: nine turbines, built as a twin from the points that flew in
 * from the city, then spinning with simulated wind; hover for live data.
 */
export function WindPark() {
  const group = useRef<Group>(null);
  useFrame(({ camera }) => {
    if (!group.current) return;
    const altitude = camera.position.distanceTo(GLOBE_CENTRE) / M - RADIUS;
    group.current.visible = altitude < LANDSCAPE_CEILING;
  });
  const first = TURBINES[0] ?? [PARK.x, PARK.z];
  const foot = terrainHeight(first[0], first[1]);
  const top = TOP;

  return (
    <group ref={group}>
      <Twin state={turbines} showPlane={false} edgeAngle={35}>
        {TURBINES.map(([x, z], i) => (
          <Turbine key={`${x}:${z}`} index={i} x={x} z={z} />
        ))}
      </Twin>
      <Label position={tuple(top)} reveal={annotations}>
        {`WINDPARK · 9 × ${TURBINE.ratedMW} MW · HOVER A TURBINE`}
      </Label>
      <Dimension
        from={tuple(landPoint(first[0] + 40, first[1], foot))}
        to={tuple(landPoint(first[0] + 40, first[1], foot + TURBINE.hub))}
        tick={[1, 0, 0]}
        label={`HUB ${TURBINE.hub} m`}
        reveal={annotations}
      />
    </group>
  );
}
