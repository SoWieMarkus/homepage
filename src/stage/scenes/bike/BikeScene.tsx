import { useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import { type Group, InstancedMesh, Matrix4, MeshStandardMaterial, PlaneGeometry, Vector3 } from "three";
import { directorNow, sceneTime } from "../../director";
import { smoothstep } from "../../lib/ease";
import { showHud } from "../../Hud";
import { palette } from "../../palette";
import { type CameraPose, presenceOf, useScene, type View } from "../../registry";
import { sceneIndex } from "../../scenes";
import { bikePresence } from "../phone/flight";
import { BIKE, bikeRig, SIGNAL_HEAD, type V3 } from "./bike";
import { Head, type HeadState } from "./Head";
import { type LoopState, loopAt } from "./loop";
import { Rider } from "./Rider";
import { RoadBike } from "./RoadBike";
import { TrafficSignal } from "./TrafficSignal";

const INDEX = sceneIndex("bike");

let cache: { clock: number; state: LoopState } = { clock: -1, state: loopAt(0) };

/** The ride right now (computed once per frame). */
export function bikeLoop(): LoopState {
  const { clock, reducedMotion } = directorNow();
  if (cache.clock !== clock) cache = { clock, state: loopAt(sceneTime(INDEX), reducedMotion) };
  return cache.state;
}

type Shot = { position: V3; target: V3; fov: number };

/** Riding along, through the rider's eyes: down onto the bar and the phone, the road beyond. */
const EYES: { wide: Shot; narrow: Shot } = {
  wide: { position: [0.12, 1.62, 0], target: [0.6, 0.85, 0], fov: 58 },
  narrow: { position: [0.1, 1.66, 0], target: [0.6, 0.85, 0], fov: 66 },
};

/** Riding along, over the right shoulder: the PrioBike app on the phone and the gaze ray into it. */
const SHOULDER: { wide: Shot; narrow: Shot } = {
  wide: { position: [-1.05, 2.3, 1.45], target: [0.38, 1.18, 0.02], fov: 34 },
  narrow: { position: [-1.4, 2.45, 1.9], target: [0.38, 1.2, 0.02], fov: 40 },
};

/** Waiting at the light ahead (relative to its mast), facing its lamps. */
const AT_LIGHT: { wide: Shot; narrow: Shot } = {
  wide: { position: [-6.5, 1.6, -1.2], target: [0, 2.0, 0.9], fov: 36 },
  narrow: { position: [-8.5, 1.7, -1.4], target: [0, 1.9, 0.9], fov: 40 },
};

const mix = (a: V3, b: V3, t: number, shift = 0): [number, number, number] => [
  a[0] + (b[0] + shift - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

/**
 * One continuous camera: through the rider's eyes, out over the shoulder for
 * the glance at the phone, ahead to the next light to watch it turn green,
 * and back into the rider's eyes before they pass it.
 */
function camera({ narrow }: View): CameraPose {
  const loop = bikeLoop();
  const eyes = EYES[narrow ? "narrow" : "wide"];
  const shoulder = SHOULDER[narrow ? "narrow" : "wide"];
  const s = loop.shoulder;
  const follow: Shot = {
    position: mix(eyes.position, shoulder.position, s),
    target: mix(eyes.target, shoulder.target, s),
    fov: eyes.fov + (shoulder.fov - eyes.fov) * s,
  };
  const light = AT_LIGHT[narrow ? "narrow" : "wide"];
  const t = loop.atLight;
  const d = loop.lights[0].distance;
  return {
    position: mix(follow.position, light.position, t, d),
    target: mix(follow.target, light.target, t, d),
    fov: follow.fov + (light.fov - follow.fov) * t,
    frame: narrow ? [0.5, 0.34] : [0.66, 0.5],
  };
}

/** What the rider looks at, in the bike frame: the phone, the light coming up, or the road. */
function lookTarget(loop: LoopState): V3 {
  if (loop.onPhone) return BIKE.phoneMount;
  const d = loop.lights[0].distance;
  if (d < 30 && d > 4) return [SIGNAL_HEAD[0] + d, SIGNAL_HEAD[1], SIGNAL_HEAD[2]];
  return [6, 0.2, 0];
}

const presence = () => presenceOf(INDEX);

const headState = (): HeadState => {
  const loop = bikeLoop();
  return {
    target: lookTarget(loop),
    phone: loop.onPhone,
    detect: loop.detect,
    // the camera sits in the head in first person: hide it there
    opacity: presence() * smoothstep(0.1, 0.6, loop.shoulder + loop.atLight),
  };
};

const riderState = () => ({ crank: bikeLoop().crank, opacity: presence() });
const ahead = () => bikeLoop().lights[0];
const passed = () => bikeLoop().lights[1];
const reducedMotion = () => directorNow().reducedMotion;

const DASH_SPACING = 1.6;
const DASH_COUNT = 70;
/** The street runs from behind the camera to well past the next light (m). */
const STREET = { from: -20, to: 80 } as const;

/** Lane dashes that scroll past with the distance ridden. */
class Dashes {
  readonly mesh = new InstancedMesh(
    new PlaneGeometry(0.7, 0.07).rotateX(-Math.PI / 2),
    new MeshStandardMaterial({ color: palette.marking, roughness: 0.8 }),
    DASH_COUNT,
  );

  constructor() {
    const m = new Matrix4();
    for (let i = 0; i < DASH_COUNT; i++) {
      this.mesh.setMatrixAt(i, m.makeTranslation(STREET.from + i * DASH_SPACING, 0.002, -0.7));
    }
    this.mesh.frustumCulled = false;
  }

  update(x: number) {
    this.mesh.position.x = -(x % DASH_SPACING);
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as MeshStandardMaterial).dispose();
  }
}

function Street({ dashes }: { dashes: Dashes }) {
  const mid = (STREET.from + STREET.to) / 2;
  const length = STREET.to - STREET.from;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[mid, -0.001, 0]}>
        <planeGeometry args={[length, 3.2]} />
        <meshStandardMaterial color={palette.asphalt} roughness={1} />
      </mesh>
      <primitive object={dashes.mesh} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[mid, 0.002, 0.85]}>
        <planeGeometry args={[length, 0.05]} />
        <meshStandardMaterial color={palette.marking} roughness={0.8} />
      </mesh>
    </group>
  );
}

/** Scene 2: the green wave. Riding on, glancing at PrioBike, every light turning green in time. */
export function BikeScene() {
  const root = useScene(INDEX, { camera, presence: bikePresence });
  const rear = useRef<Group>(null);
  const front = useRef<Group>(null);
  const [dashes] = useState(() => new Dashes());
  useEffect(() => () => dashes.dispose(), [dashes]);

  useFrame(({ camera: eye, size }) => {
    const loop = bikeLoop();
    dashes.update(loop.x);
    const spin = -loop.x / BIKE.wheelRadius;
    if (rear.current) rear.current.rotation.z = spin;
    if (front.current) front.current.rotation.z = spin;

    // HUD over the head: the thesis' one question, looking at the phone or not
    const text = loop.onPhone
      ? `Looking at phone for ${loop.glanceFor.toFixed(1)} s`
      : "Not looking at phone";
    hudAt.set(...RIDER_HUD);
    showHud(hudAt, eye, size, text, presence() * loop.detect * loop.shoulder * (1 - loop.atLight), {
      id: "gaze",
      hit: loop.onPhone,
    });
  });

  return (
    <group ref={root}>
      <Street dashes={dashes} />
      <TrafficSignal light={ahead} opacity={presence} />
      <TrafficSignal light={passed} opacity={presence} />
      <group
        ref={(el) => {
          bikeRig.body = el;
        }}
      >
        <RoadBike wheels={[rear, front]} crank={() => bikeLoop().crank} />
        <Rider state={riderState} />
        <Head state={headState} reducedMotion={reducedMotion} />
      </group>
    </group>
  );
}

/** Between the face and the phone, on the camera's side (anchored at its bottom centre). */
const RIDER_HUD: V3 = [0.4, 1.42, 0.3];
const hudAt = new Vector3();
