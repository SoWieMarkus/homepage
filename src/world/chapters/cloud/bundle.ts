import { Quaternion, Vector3 } from "three";
import { smoothstep } from "../../../story/progress";
import { BIKE_REST, M } from "../bike/rig";
import { terrainHeight } from "../wind/countryside";
import { landPoint, landUpright, mulberry32, PARK, turbinePositions } from "../wind/geo";
import { restAngle } from "../wind/morph";
import { turbineSurfacePoint } from "../wind/turbine";
import { COLS, ROWS } from "./cortex";
import { HALL_LAND, hallPoint } from "./earth";
import { colX, facing, RACK, rowZ, SERVER } from "./hall";
import { T } from "./timing";

/*
 * The hand-off from the wind farm to the data hall: the turbines dissolve
 * into points again, which gather into one tight bundle, a fibre of light
 * with packets running along it, follow the curve of the land to Walldorf
 * and fan out onto the server fronts as the racks rise. Land space, metres.
 */

const toHall = new Vector3(HALL_LAND.x - PARK.x, 0, HALL_LAND.z - PARK.z).normalize();

export const FLOW = {
  count: 24_000,
  /** departures are spread over the first `lead` of the flow… */
  lead: 0.5,
  /** radius of the bundle (m) */
  radius: 22,
  /** the bundle's centre line runs from just past the farm… */
  from: { x: PARK.x + toHall.x * 900, z: PARK.z + toHall.z * 900, h: 260 },
  /** …to just before the hall, rising in an arc in between */
  to: { x: HALL_LAND.x - toHall.x * 500, z: HALL_LAND.z - toHall.z * 500, h: 220 },
  arc: 380,
  /** share of each flight spent gathering into the bundle, and fanning out at the end */
  gather: 0.22,
  spread: 0.22,
} as const;

/** Point on the bundle's centre line at u (0..1), as land (x, z) and height. */
export function spineAt(u: number): { x: number; z: number; h: number } {
  const { from, to, arc } = FLOW;
  return {
    x: from.x + (to.x - from.x) * u,
    z: from.z + (to.z - from.z) * u,
    h: from.h + (to.h - from.h) * u + arc * Math.sin(Math.PI * u),
  };
}

export interface FlowPoints {
  /** start on a turbine (land space 3D) */
  source: Float32Array;
  /** landing spot on a server front (land space 3D) */
  dest: Float32Array;
  /** (departure 0..lead, angle around the bundle, radius 0..1) */
  shape: Float32Array;
}

/** Every point: where it starts on a turbine, where it lands in the hall, when it leaves. */
export function flowPoints(count: number = FLOW.count, seed = 808): FlowPoints {
  const rand = mulberry32(seed);
  // the turbines nearest Walldorf leave first, so the farm dissolves towards the hall
  const turbines = turbinePositions()
    .map(([x, z], index) => ({
      index,
      base: landPoint(x, z, terrainHeight(x, z)),
      up: landUpright(x, z, new Quaternion()),
      distance: Math.hypot(HALL_LAND.x - x, HALL_LAND.z - z),
    }))
    .toSorted((a, b) => a.distance - b.distance);
  const source = new Float32Array(count * 3);
  const dest = new Float32Array(count * 3);
  const shape = new Float32Array(count * 3);
  const p = new Vector3();
  for (let i = 0; i < count; i++) {
    const rank = i % turbines.length;
    const t = turbines[rank]!;
    turbineSurfacePoint(restAngle(t.index), rand, p);
    p.applyQuaternion(t.up).add(t.base);
    source.set([p.x, p.y, p.z], i * 3);

    const row = Math.floor(rand() * ROWS);
    const col = Math.floor(rand() * COLS);
    const front = rowZ(row) + facing(row) * (RACK.d / 2 + 0.02);
    hallPoint(
      colX(col) + (rand() - 0.5) * RACK.w * 0.9,
      SERVER.base + rand() * (RACK.h - SERVER.base - 0.1),
      front,
      p,
    );
    dest.set([p.x, p.y, p.z], i * 3);

    const order = rank / (turbines.length - 1);
    shape.set([FLOW.lead * (0.7 * order + 0.3 * rand()), rand() * Math.PI * 2, Math.sqrt(rand())], i * 3);
  }
  return { source, dest, shape };
}

/** 0..1 through the flow at progress p. */
export const flowProgress = (p: number) => smoothstep(T.flow[0], T.flow[1], p);
export const followActive = (p: number) => p > T.follow[0] && p < T.follow[1];

const tmp = new Vector3();
const world = (x: number, z: number, h: number): [number, number, number] => {
  landPoint(x, z, h, tmp).multiplyScalar(M).add(BIKE_REST);
  return [tmp.x, tmp.y, tmp.z];
};

/** Camera riding beside the bundle: a little behind, to the side and above, looking ahead along it. */
export function followPose(p: number): {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
} {
  const u = 0.05 + 0.88 * smoothstep(T.follow[0], T.follow[1], p);
  const at = spineAt(u);
  const ahead = spineAt(Math.min(1, u + 0.09));
  const side = { x: -toHall.z, z: toHall.x };
  return {
    position: world(at.x - toHall.x * 260 + side.x * 240, at.z - toHall.z * 260 + side.z * 240, at.h + 170),
    target: world(ahead.x, ahead.z, ahead.h - 40),
    fov: 50,
  };
}
