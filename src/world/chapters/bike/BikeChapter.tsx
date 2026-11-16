import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import {
  BufferGeometry,
  Float32BufferAttribute,
  type Group,
  LineBasicMaterial,
  LineSegments,
  Vector3,
} from "three";
import { storyNow } from "../../../story/store";
import { Label } from "../../annotations/Label";
import { palette } from "../../palette";
import { Twin } from "../../scan/Twin";
import { FirstPersonGaze } from "./FirstPersonGaze";
import { GazeHead } from "./Gaze";
import { Fading, Road, RoadBike } from "./parts";
import { bikeFrame } from "./refs";
import { Rider } from "./Rider";
import {
  BIKE,
  bikePosition,
  crankAngle,
  labPresence,
  lookPresence,
  M,
  PHONE_REST,
  phase,
  rolled,
  SCAN_DIRECTION,
  sceneState,
  T,
} from "./rig";
import { TrafficSignal } from "./TrafficSignal";

/** Riding speed once the phone is mounted (world units per second). */
const RIDE_SPEED = 9;

const scene = () => sceneState(storyNow().progress);
const scenery = () => 1 - phase(T.convert, storyNow().progress);
const labReveal = () => ({ value: 0.85 + 0.15 * labPresence(storyNow().progress), exiting: false });
const lookReveal = () => ({ value: 0.85 + 0.15 * lookPresence(storyNow().progress), exiting: false });

function createAxes(): LineSegments {
  const L = 0.9;
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new Float32BufferAttribute([0, 0, 0, L, 0, 0, 0, 0, 0, 0, L, 0, 0, 0, 0, 0, 0, L], 3),
  );
  const lines = new LineSegments(geometry, new LineBasicMaterial({ color: palette.wire, transparent: true }));
  lines.position.copy(PHONE_REST);
  lines.raycast = () => {};
  return lines;
}

function fadeAxes(axes: LineSegments, presence: number) {
  (axes.material as LineBasicMaterial).opacity = presence;
  axes.visible = presence > 0.01;
}

/**
 * Chapter 2: the diploma thesis. A road cyclist with the phone on the stem,
 * a red light ahead that turns green, and the twin: a stick figure whose gaze
 * searches for the phone.
 */
export function BikeChapter() {
  const bike = useRef<Group>(null);
  const rearWheel = useRef<Group>(null);
  const frontWheel = useRef<Group>(null);
  const ridden = useRef(0);
  const position = useMemo(() => new Vector3(), []);

  // distance in metres (the group is scaled by M)
  const distance = () => (rolled(storyNow().progress) + ridden.current) / M;
  const crank = () => crankAngle(distance());

  useFrame((_, dt) => {
    const { progress: p, reducedMotion } = storyNow();
    const g = bike.current;
    if (!g) return;
    g.visible = p > T.rollIn[0] - 0.02 && p < T.exit[1] + 0.02;
    if (!g.visible) return;
    g.position.copy(bikePosition(p, position));

    // keep riding (wheels, cranks, road) from the landing until the twin leaves
    if (!reducedMotion && p > T.land[1] && p < T.exit[0]) ridden.current += dt * RIDE_SPEED;
    const angle = -distance() / BIKE.wheelRadius;
    if (rearWheel.current) rearWheel.current.rotation.z = angle;
    if (frontWheel.current) frontWheel.current.rotation.z = angle;
  });

  return (
    <>
      <group ref={bike} scale={M} visible={false}>
        <group ref={bikeFrame}>
          <Twin state={scene} direction={SCAN_DIRECTION} dynamic>
            <RoadBike wheels={[rearWheel, frontWheel]} crank={crank} />
          </Twin>
          <Rider crank={crank} />
        </group>
        <GazeHead />
        <Fading opacity={scenery}>
          <Road distance={distance} />
        </Fading>
        <TrafficSignal />
        <Label position={[6, 1.4, 0]} reveal={lookReveal}>
          MOVE TO LOOK AROUND
        </Label>
      </group>
      <OriginGizmo />
      <FirstPersonGaze />
    </>
  );
}

/** Axes and "(0, 0, 0)" at the phone once the scene has become its twin. */
function OriginGizmo() {
  const [axes] = useState(createAxes);

  useFrame(() => fadeAxes(axes, labPresence(storyNow().progress)));

  return (
    <>
      <primitive object={axes} />
      <Label position={[PHONE_REST.x + 0.35, PHONE_REST.y - 0.35, 0]} reveal={labReveal}>
        PHONE · (0, 0, 0)
      </Label>
    </>
  );
}
