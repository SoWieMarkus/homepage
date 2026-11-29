import { smoothstep } from "../../lib/ease";
import { TURBINE } from "./turbine";

/*
 * Scene 3, the digital twin of one wind turbine and a PV field, plays on
 * its own in rounds of LOOP seconds, one day each:
 *
 *   0 – 4   a scan sweeps up the turbine; the live labels appear
 *   4 – 24  the day goes by: PV trackers follow the sun, a gust mid-morning
 *           spins the rotor up, the sun goes down
 *
 * Pure functions of seconds-into-the-round; the scene only draws them.
 */

export const LOOP = 24;
/** Peak output of the PV field (kW). */
export const PV_PEAK_KW = 950;

const bump = (s: number, at: number, width: number) => Math.exp(-(((s - at) / width) ** 2));

/** Direction towards the sun (unit vector): rises in −x, sets in +x, from the camera's side. */
export function sunDirection(s: number): [number, number, number] {
  const a = (Math.PI * s) / LOOP;
  const x = -Math.cos(a) * 0.85;
  const y = Math.sin(a) * 0.95 + 0.06;
  const z = 0.45;
  const l = Math.hypot(x, y, z);
  return [x / l, y / l, z / l];
}

/** Solar irradiance on the field (W/m²). */
export function irradiance(s: number): number {
  const elevation = Math.asin(sunDirection(s)[1]);
  return 1000 * Math.max(0, Math.sin(elevation)) ** 1.25;
}

/** Wind speed at hub height (m/s): a steady breeze, one gust per day. */
export const windSpeed = (s: number) => 7.2 + 5 * bump(s, 7.5, 1.4) + 0.5 * Math.sin(s * 1.7);

/** Power curve (MW): nothing below cut-in, cubic up to rated, cut-out in a storm. */
export function turbinePower(wind: number): number {
  if (wind < 3 || wind > 25) return 0;
  return TURBINE.ratedMW * Math.min(1, ((wind - 3) / 9) ** 3);
}

/** Rotor speed (rpm) for a wind speed. */
export const rotorRpm = (wind: number) => Math.min(14, Math.max(0, (wind - 2.5) * 1.6));

/** Single-axis tracker tilt (radians about the rows' axis) towards the sun, limited to ±55°. */
export function trackerTilt(s: number): number {
  const [x, y] = sunDirection(s);
  const limit = (55 * Math.PI) / 180;
  return Math.max(-limit, Math.min(limit, Math.atan2(-x, y)));
}

export interface TwinState {
  s: number;
  sun: [number, number, number];
  /** 0..1 sunlight strength */
  daylight: number;
  wind: number;
  rpm: number;
  turbineMW: number;
  irradiance: number;
  pvKW: number;
  /** 0..1 height of the scan plane; null while no scan runs */
  scan: number | null;
  /** 0..1 live labels on screen */
  labels: number;
}

export function twinAt(t: number, reducedMotion = false): TwinState {
  const s = reducedMotion ? LOOP * 0.4 : ((t % LOOP) + LOOP) % LOOP;
  const wind = windSpeed(s);
  const sun = sunDirection(s);
  const irr = irradiance(s);
  const scanT = (s - 0.6) / 3.4;
  return {
    s,
    sun,
    daylight: 0.25 + 0.75 * Math.max(0, sun[1]) ** 0.6,
    wind,
    rpm: reducedMotion ? 0 : rotorRpm(wind),
    turbineMW: turbinePower(wind),
    irradiance: irr,
    pvKW: (PV_PEAK_KW * irr) / 1000,
    scan: reducedMotion || scanT < 0 || scanT > 1 ? null : scanT,
    labels: reducedMotion ? 1 : smoothstep(1.5, 2.5, s) * (1 - smoothstep(LOOP - 1, LOOP - 0.2, s)),
  };
}

/** PV output so far today as a tiny bar chart (levels 0..1), `n` buckets wide. */
export function sparkline(s: number, n = 10): number[] {
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const at = ((i + 0.5) / n) * LOOP;
    if (at > s) break;
    out.push(irradiance(at) / 1000);
  }
  return out;
}
