import { smoothstep } from "../../lib/ease";
import { crankAngle } from "./bike";

/*
 * Scene 2 is the green wave PrioBike is made for: the rider never stops.
 * The camera rides along. Before each light it flies ahead to watch the
 * light switch from red to green, then flies back to the rider, who rolls
 * through without braking. On the way the rider glances at the phone; the
 * gaze model (the diploma thesis) only answers one question: looking at
 * the phone, yes or no.
 *
 * The bike stays where the phone landed (the origin); the street and the
 * lights move past it. Everything here is a pure function of time.
 */

/** Cruising speed (m/s), ≈ 21 km/h. */
export const SPEED = 6;
/** Distance between two lights (m): one light every 11 s. */
export const SPACING = 66;
/** Where the first light stands (m from the start). */
const FIRST = 70;
/** A light turns red+amber, then green, this far ahead of the rider (m). */
const RED_AMBER_AT = 26;
const GREEN_AT = 24;
/** Seconds to reach cruising speed; the ride starts as the phone takes off. */
const RAMP = 2;
/**
 * Per light, the camera rides first person, swings out over the shoulder,
 * flies to the light, and flies back into the rider's eyes (distance to the
 * light, m).
 */
const SHOULDER_AT: [number, number] = [65, 59];
const FLY = { out: [40, 30], back: [20, 12] } as const;
/** Glances at the phone, by distance to the next light (m, from far to near). */
const GLANCES: [number, number][] = [[50, 42]];

export type Signal = "red" | "redAmber" | "green";

export interface Light {
  /** distance from the bike (m); negative once passed */
  distance: number;
  signal: Signal;
}

export interface LoopState {
  /** metres ridden */
  x: number;
  speed: number;
  crank: number;
  /** the light ahead and the one just passed */
  lights: [Light, Light];
  /** 0 riding along with the rider … 1 at the light ahead */
  atLight: number;
  /** riding along: 0 first person … 1 over the shoulder */
  shoulder: number;
  /** the rider looks at the phone */
  onPhone: boolean;
  /** seconds the current glance has lasted */
  glanceFor: number;
  /** 0..1 face mesh, gaze and HUD on screen */
  detect: number;
}

/** Metres ridden after `t` seconds: a smooth start, then cruising. */
export function ridden(t: number): number {
  if (t <= 0) return 0;
  if (t < RAMP) {
    const u = t / RAMP;
    // integral of smoothstep over the ramp
    return SPEED * RAMP * (u * u * u - 0.5 * u * u * u * u);
  }
  return SPEED * (RAMP / 2 + (t - RAMP));
}

export function signalAt(distance: number): Signal {
  if (distance > RED_AMBER_AT) return "red";
  if (distance > GREEN_AT) return "redAmber";
  return "green";
}

/** How far the camera has flown out to the light ahead. */
export const atLight = (d: number) =>
  smoothstep(FLY.out[0], FLY.out[1], d) * (1 - smoothstep(FLY.back[0], FLY.back[1], d));

/**
 * Riding along: first person, then over the shoulder for the glance at the
 * phone; back to first person while the camera is away at the light.
 */
export const shoulderView = (d: number) =>
  smoothstep(SHOULDER_AT[0], SHOULDER_AT[1], d) * smoothstep(22, 28, d);

/** Everything the scene shows at `t` seconds since it started. */
export function loopAt(t: number, reducedMotion = false): LoopState {
  // reduced motion: hold the moment the rider checks the phone
  const x = reducedMotion ? FIRST - 46 : ridden(t);
  const index = Math.max(0, Math.ceil((x - FIRST) / SPACING));
  const ahead = FIRST + index * SPACING - x;
  const glance = GLANCES.find(([from, to]) => ahead <= from && ahead > to);
  const speed = reducedMotion ? 0 : t < RAMP ? SPEED * smoothstep(0, RAMP, t) : SPEED;
  return {
    x,
    speed,
    crank: crankAngle(x) + 0.6,
    lights: [
      { distance: ahead, signal: signalAt(ahead) },
      // before the first light there is none behind (not one standing right in front of the bike)
      { distance: index === 0 ? -1000 : ahead - SPACING, signal: "green" },
    ],
    atLight: reducedMotion ? 0 : atLight(ahead),
    // the ride opens over the shoulder, where the phone just landed
    shoulder: reducedMotion ? 1 : index === 0 ? smoothstep(22, 28, ahead) : shoulderView(ahead),
    onPhone: glance !== undefined,
    glanceFor: glance ? (glance[0] - ahead) / SPEED : 0,
    detect: reducedMotion ? 1 : smoothstep(0.6, 1.6, t),
  };
}
