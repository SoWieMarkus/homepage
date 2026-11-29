import { useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import { type Group, Vector3 } from "three";
import { directorNow, sceneTime } from "../../director";
import { showHud } from "../../Hud";
import { lerp, smoothstep } from "../../lib/ease";
import { mulberry32 } from "../../lib/random";
import { type CameraPose, presenceOf, useScene, type View } from "../../registry";
import { sceneIndex } from "../../scenes";
import { ROWS } from "./cortex";
import { GLOBE_CENTRE, REGIONS } from "./geo";
import { Globe, WALLDORF_LOCAL } from "./Globe";
import { DataHall, VM_AT } from "./Hall";
import {
  type CloudState,
  cloudAt,
  column,
  FILTERS,
  filterPlane,
  flight,
  HALL_X,
  hostPosition,
  RACK,
  request,
  spin,
} from "./loop";

const INDEX = sceneIndex("cloud");

let cache: { clock: number; state: CloudState } = { clock: -1, state: cloudAt(0) };

/** The scene right now (computed once per frame). */
export function cloudNow(): CloudState {
  const { clock, reducedMotion } = directorNow();
  if (cache.clock !== clock) cache = { clock, state: cloudAt(sceneTime(INDEX), reducedMotion) };
  return cache.state;
}

// --- camera ------------------------------------------------------------------

interface Shot {
  target: Vector3;
  dir: Vector3;
  wide: number;
  narrow: number;
}

const HALL: Shot = {
  target: new Vector3(0, 1.1, 0),
  dir: new Vector3(0.6, 0.42, 0.68).normalize(),
  wide: 15,
  narrow: 22,
};
const GERMANY: Shot = {
  target: new Vector3(0, 0, 0),
  dir: new Vector3(0.12, 0.92, 0.37).normalize(),
  wide: 42,
  narrow: 62,
};
const EARTH: Shot = {
  target: GLOBE_CENTRE.clone().add(new Vector3(0, 22, 0)),
  dir: new Vector3(0.16, 0.8, 0.58).normalize(),
  wide: 205,
  narrow: 290,
};
const UP = new Vector3(0, 1, 0);
const dir = new Vector3();
const target = new Vector3();

/** In the hall, drifting round a little; then straight up over Walldorf, Germany, the globe. */
function camera({ narrow }: View): CameraPose {
  const { s, zoom } = cloudNow();
  const a = smoothstep(0, 0.42, zoom);
  const b = smoothstep(0.42, 1, zoom);
  // the drift turns back while the camera is far out (hall direction has no weight there),
  // so the descent ends where the next round starts and the loop is seamless
  const drift = (Math.min(s, 13) / 13) * (1 - smoothstep(17, 27, s));
  const hallDir = HALL.dir.clone().applyAxisAngle(UP, -0.3 + 0.35 * drift);
  dir.copy(hallDir).lerp(GERMANY.dir, a).lerp(EARTH.dir, b).normalize();
  target.copy(HALL.target).lerp(GERMANY.target, a).lerp(EARTH.target, b);
  const d = (shot: Shot) => Math.log(narrow ? shot.narrow : shot.wide);
  const distance = Math.exp(lerp(lerp(d(HALL), d(GERMANY), a), d(EARTH), b));
  const eye = target.clone().addScaledVector(dir, distance);
  return {
    position: [eye.x, eye.y, eye.z],
    target: [target.x, target.y, target.z],
    fov: 40,
    frame: narrow ? [0.5, 0.36] : [0.64, 0.5],
  };
}

// --- scene -------------------------------------------------------------------

const at = new Vector3();

/** Scene 4: Cortex places a VM in the data hall, then the view rises to the globe. */
export function CloudScene() {
  const [hall] = useState(() => new DataHall());
  const [globe] = useState(() => new Globe());
  const [cloud] = useState(() => (n: number) => {
    const rand = mulberry32(31);
    // far out, the globe's land is what flies on (into the CV's stars); otherwise the racks
    if (cloudNow().zoom > 0.5) return globe.surface(n, rand);
    const out = new Float32Array(n * 3);
    const count = hall.surface.length / 3;
    for (let i = 0; i < n; i++) {
      const k = Math.floor(rand() * count) * 3;
      out.set(hall.surface.subarray(k, k + 3), i * 3);
    }
    return out;
  });
  const root = useScene(INDEX, { camera, cloud });
  const hallGroup = useRef<Group>(null);
  useEffect(
    () => () => {
      hall.dispose();
      globe.dispose();
    },
    [hall, globe],
  );

  useFrame(({ camera: eye, size, gl, clock }) => {
    const { s, round, zoom } = cloudNow();
    const presence = presenceOf(INDEX);

    // the hall shrinks into Walldorf as the camera rises
    const shrink = smoothstep(0.02, 0.3, zoom);
    const scale = 1 - 0.997 * shrink;
    hallGroup.current?.scale.setScalar(scale);
    const hallOpacity = presence * (1 - smoothstep(0.18, 0.3, zoom));
    const state = hall.update(round, s, clock.elapsedTime, hallOpacity, 1 - shrink, gl.getPixelRatio());

    const turn = spin(s);
    globe.update(
      clock.elapsedTime,
      turn,
      presence,
      smoothstep(0.04, 0.22, zoom),
      smoothstep(0.22, 0.38, zoom),
      smoothstep(0.5, 0.85, zoom),
    );

    // labels in the hall
    const vm = round.vm;
    at.set(VM_AT[0], VM_AT[1] + 0.7, VM_AT[2]).multiplyScalar(scale);
    showHud(
      at,
      eye,
      size,
      `VM REQUEST\n${vm.name} · ${vm.cpu} vCPU · ${vm.ram} GB`,
      hallOpacity * request(s) * (1 - flight(s)),
      {
        id: "cloud-vm",
      },
    );
    const plane = filterPlane(s);
    const filter = plane ? FILTERS[plane.index] : undefined;
    const out = filter ? [...round.decision.rejected.values()].filter((r) => r === filter.reason).length : 0;
    at.set(plane?.x ?? 0, 3.1, ((ROWS - 1) / 2) * RACK.rowGap + 1.2).multiplyScalar(scale);
    showHud(at, eye, size, filter ? `${filter.label}\n${out} hosts out` : "", filter ? hallOpacity : 0, {
      id: "cloud-filter",
    });
    const weighing = smoothstep(7, 7.4, s) * (1 - smoothstep(9.4, 9.8, s));
    at.set(HALL_X + 0.6, RACK.height + 1.5, 0).multiplyScalar(scale);
    showHud(
      at,
      eye,
      size,
      `WEIGHING · ${round.decision.scores.size} hosts left
best score wins`,
      hallOpacity * weighing,
      {
        id: "cloud-weigh",
        anchor: "right",
      },
    );
    const winner = state.winner;
    if (winner) {
      const [wx, wz] = hostPosition(winner);
      at.set(wx, RACK.height + 0.4 + 3.6 * column(round, winner, s), wz).multiplyScalar(scale);
      const placed = smoothstep(11.2, 11.6, s) * (1 - smoothstep(12.8, 13.2, s));
      showHud(at, eye, size, `PLACED ON ${winner.id}`, hallOpacity * placed, {
        id: "cloud-placed",
        hit: true,
      });
    }

    // label on the globe, at Walldorf
    at.copy(WALLDORF_LOCAL).applyQuaternion(globe.group.quaternion).add(GLOBE_CENTRE);
    const world = smoothstep(0.8, 0.95, zoom);
    showHud(at, eye, size, `${REGIONS.length} REGIONS WORLDWIDE`, presence * world, {
      id: "cloud-world",
      anchor: "right",
    });
  });

  return (
    <group ref={root}>
      <group ref={hallGroup}>
        <primitive object={hall.points} />
        <primitive object={hall.vm} />
        <primitive object={hall.plane} />
      </group>
      <primitive object={globe.group} />
    </group>
  );
}
