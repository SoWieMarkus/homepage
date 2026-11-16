import { Vector3 } from "three";
import type { ScanState } from "../../scan/scanMaterial";
import { BIKE_REST, M, phase, T as BIKE_T } from "../bike/rig";

/*
 * Chapter 3 is real geography, in metres, with the cyclist's street as the
 * origin ("land" space). The city has surrounded the cyclist all along; the
 * distance fog only lets it emerge once the camera lifts off. The camera then
 * flies out of Hamburg to a wind farm in the countryside.
 *
 * Land space → world: scale by M and offset by the parked bike.
 */

export const landToWorld = (x: number, y: number, z: number, out = new Vector3()) =>
  out.set(x, y, z).multiplyScalar(M).add(BIKE_REST);

/** Progress windows for chapter 3 (spans 2..3). */
export const T = {
  lift: [1.98, 2.25],
  cityNames: [2.12, 2.48],
  park: [2.55, 3.05],
} as const;

// --- city -----------------------------------------------------------------------

export interface Building {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
}

/** Half extent of the city (m) and block pitch (m). */
export const CITY = { half: 810, block: 90, street: 20 } as const;

/** Lake in the north (the Alster) and the river in the south (the Elbe). */
export const ALSTER = { x0: -260, x1: -40, z0: -340, z1: -160 } as const;
export const ELBE = { z0: 470, z1: 690 } as const;

/** Small deterministic PRNG so the city looks the same on every visit. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const inWater = (x: number, z: number, margin: number) =>
  (x > ALSTER.x0 - margin && x < ALSTER.x1 + margin && z > ALSTER.z0 - margin && z < ALSTER.z1 + margin) ||
  (z > ELBE.z0 - margin && z < ELBE.z1 + margin);

/**
 * Street grid with blocks of 1–4 buildings. Streets run on multiples of the
 * block pitch, so z = 0 (the cyclist's street) is always free.
 */
export function cityLayout(seed = 20231215): Building[] {
  const rand = mulberry32(seed);
  const { half, block, street } = CITY;
  const size = block - street;
  const out: Building[] = [];
  for (let bx = -half + block / 2; bx < half; bx += block) {
    for (let bz = -half + block / 2; bz < half; bz += block) {
      if (inWater(bx, bz, size / 2) || rand() < 0.07) continue; // water and small parks
      const centre = Math.hypot(bx, bz);
      const tall = centre < 320 ? 1.6 : centre < 600 ? 1.15 : 0.85;
      const split = rand() < 0.5 ? 1 : 2;
      const cell = size / split;
      for (let i = 0; i < split; i++) {
        for (let j = 0; j < split; j++) {
          if (split === 2 && rand() < 0.15) continue; // courtyards
          out.push({
            x: bx - size / 2 + cell * (i + 0.5),
            z: bz - size / 2 + cell * (j + 0.5),
            w: cell - 4,
            d: cell - 4,
            h: (12 + rand() * 16) * tall,
          });
        }
      }
    }
  }
  return out;
}

// --- wind farm -------------------------------------------------------------

/** Centre of the wind farm (m), north-east of the city. */
export const PARK = new Vector3(6200, 0, -2100);
export const TURBINE = { hub: 100, rotor: 60, ratedMW: 4.2 } as const;

/** 3 × 3 staggered layout around the park centre. */
export function turbinePositions(): [number, number][] {
  const out: [number, number][] = [];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      out.push([PARK.x + (col - 1) * 480 + (row % 2) * 160, PARK.z + (row - 1) * 420]);
    }
  }
  return out;
}

/** Simulated wind at a turbine (m/s): gusty but smooth. */
export function windSpeed(t: number, i: number): number {
  return 8.5 + 2.6 * Math.sin(t * 0.21 + i * 0.9) + 0.9 * Math.sin(t * 1.3 + i * 2.1);
}

/** Simplified power curve: cut-in 3 m/s, rated at 12 m/s (MW). */
export function power(v: number): number {
  const x = Math.min(1, Math.max(0, (v - 3) / 9));
  return TURBINE.ratedMW * x ** 3;
}

/** Rotor speed (rpm). */
export function rotorRpm(v: number): number {
  return v < 3 ? 0 : 5 + 7 * Math.min(1, (v - 3) / 9);
}

// --- twin states -----------------------------------------------------------

/**
 * The city: solid around the cyclist, converts with the rest of the street
 * scene, almost disappears for the gaze lab, then returns as a blueprint
 * when the camera lifts off.
 */
export function cityState(p: number): ScanState {
  const convert = phase(BIKE_T.convert, p);
  const lab = phase(BIKE_T.lab, p);
  const lift = phase(T.lift, p);
  const wire = 0.22 + 0.3 * convert - 0.4 * lab * (1 - lift) + 0.35 * lift;
  return { sign: -1, solid: convert, wire: 0, wireOpacity: Math.max(0, Math.min(1, wire)) };
}

/** 0..1 presence of the city names. */
export const cityNames = (p: number) =>
  phase([T.cityNames[0], T.cityNames[0] + 0.06], p) * (1 - phase([T.cityNames[1] - 0.06, T.cityNames[1]], p));

/** 0..1 how interactive / annotated the wind farm is. */
export const parkPresence = (p: number) =>
  phase([T.park[0], T.park[0] + 0.06], p) * (1 - phase([T.park[1] - 0.06, T.park[1]], p));
