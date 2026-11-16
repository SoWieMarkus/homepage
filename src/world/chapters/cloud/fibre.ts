import { CatmullRomCurve3, Vector3 } from "three";
import { smoothstep } from "../../../story/progress";
import { BIKE_REST, M } from "../bike/rig";
import { terrainHeight } from "../wind/countryside";
import { landPoint, PARK } from "../wind/geo";
import { hallPoint } from "./earth";
import { HATCH } from "./hall";
import { T } from "./timing";

/*
 * The fibre from the wind farm to the data hall at Walldorf (land space,
 * metres). It drops into the ground through a shaft beside the turbines,
 * runs underground along the curve of the land and comes up through a hatch
 * in the hall's middle aisle. The camera rides inside it.
 */

/** Where the shaft opens, a little south-west of the turbines (land x, z). */
export const SHAFT = { x: PARK.x - 700, z: PARK.z + 700 } as const;
/** Inner radius of the cable (m): roomy enough to fly through. */
export const CABLE_RADIUS = 3.2;
const DEPTH = -36;

function cablePoints(): Vector3[] {
  const ground = terrainHeight(SHAFT.x, SHAFT.z);
  return [
    landPoint(SHAFT.x, SHAFT.z, ground + 6),
    landPoint(SHAFT.x, SHAFT.z, ground - 16),
    landPoint(SHAFT.x - 160, SHAFT.z + 150, DEPTH),
    landPoint(4200, -100, DEPTH),
    landPoint(2500, 1150, DEPTH),
    landPoint(900, 2250, DEPTH),
    hallPoint(HATCH.x - 70, DEPTH + 8, HATCH.z),
    hallPoint(HATCH.x - 10, -10, HATCH.z),
    hallPoint(HATCH.x, -3, HATCH.z),
    hallPoint(HATCH.x, 1.2, HATCH.z),
  ];
}

/** The cable's centre line in land space. */
export const CABLE = new CatmullRomCurve3(cablePoints(), false, "centripetal");
export const CABLE_LENGTH = CABLE.getLength();

/** 0..1 how far along the cable the camera is at progress p. */
export const cableProgress = (p: number) => smoothstep(T.cable[0], T.cable[1], p);
export const cableActive = (p: number) => p > T.cable[0] && p < T.cable[1];

const tmp = new Vector3();
const toWorld = (v: Vector3): [number, number, number] => {
  tmp.copy(v).multiplyScalar(M).add(BIKE_REST);
  return [tmp.x, tmp.y, tmp.z];
};

/** Camera inside the cable at progress p: on the centre line, looking ahead along it. */
export function cablePose(p: number): {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
} {
  const u = cableProgress(p);
  const at = CABLE.getPointAt(u);
  const ahead = at.clone().addScaledVector(CABLE.getTangentAt(u), 30);
  return { position: toWorld(at), target: toWorld(ahead), fov: 72 };
}
