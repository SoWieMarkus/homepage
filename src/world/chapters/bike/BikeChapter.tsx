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
import { GazeHead } from "./Gaze";
import { Bicycle, Fading, Road, RiderBody, TrafficLight } from "./parts";
import { bikeFrame } from "./refs";
import {
  BIKE,
  bikePosition,
  labPresence,
  M,
  PHONE_REST,
  phase,
  rolled,
  SCAN_DIRECTION,
  sceneState,
  T,
} from "./rig";

/** Riding speed once the phone is mounted (world units per second). */
const RIDE_SPEED = 9;

const scene = () => sceneState(storyNow().progress);
const scenery = () => 1 - phase(T.convert, storyNow().progress);
const labReveal = () => ({ value: 0.85 + 0.15 * labPresence(storyNow().progress), exiting: false });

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

/** Chapter 2: the diploma thesis. A cyclist, the phone on the handlebar, the gaze. */
export function BikeChapter() {
  const bike = useRef<Group>(null);
  const rearWheel = useRef<Group>(null);
  const frontWheel = useRef<Group>(null);
  const ridden = useRef(0);
  const position = useMemo(() => new Vector3(), []);

  useFrame((_, dt) => {
    const p = storyNow().progress;
    const g = bike.current;
    if (!g) return;
    g.visible = p > T.rollIn[0] - 0.02 && p < T.exit[1] + 0.02;
    if (!g.visible) return;
    g.position.copy(bikePosition(p, position));

    // keep riding (wheels, road) between landing and the twin conversion
    if (p > T.land[1] && p < T.convert[0]) ridden.current += dt * RIDE_SPEED;
    const distance = rolled(p) + ridden.current;
    const angle = -distance / (BIKE.wheelRadius * M);
    if (rearWheel.current) rearWheel.current.rotation.z = angle;
    if (frontWheel.current) frontWheel.current.rotation.z = angle;
  });

  // road distance is in metres inside the scaled group
  const roadDistance = () => (rolled(storyNow().progress) + ridden.current) / M;

  return (
    <>
      <group ref={bike} scale={M} visible={false}>
        <group ref={bikeFrame}>
          <Twin state={scene} direction={SCAN_DIRECTION} dynamic>
            <Bicycle wheels={[rearWheel, frontWheel]} />
            <RiderBody />
          </Twin>
        </group>
        <GazeHead />
        <Fading opacity={scenery}>
          <Road distance={roadDistance} />
          <TrafficLight />
        </Fading>
      </group>
      <OriginGizmo />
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
      <Label position={[PHONE_REST.x + 0.95, PHONE_REST.y, 0]} reveal={labReveal}>
        x
      </Label>
      <Label position={[PHONE_REST.x, PHONE_REST.y + 0.95, 0]} reveal={labReveal}>
        y
      </Label>
    </>
  );
}
