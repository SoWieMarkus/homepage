import { smoothstep } from "../../lib/ease";
import {
  COLS,
  createHosts,
  decide,
  type Decision,
  type Host,
  type Rejection,
  ROWS,
  type VmRequest,
} from "./cortex";

/*
 * Scene 4 plays on its own, in rounds of LOOP seconds. Each round places one
 * VM in the data hall the way Cortex does, then rises over Walldorf to the
 * globe and comes back down for the next VM:
 *
 *   0 –  2.5  a VM request takes shape above the hall
 *   2.5 – 7   filters sweep through the racks; hosts that cannot take it go dark
 *   7  –  9.5 weighing: score columns rise over the remaining hosts
 *   9.5 – 12.5 placement: the VM flows into the best host, a pulse runs through the hall
 *  13.5 – 18 straight up over Walldorf to the whole globe with every region
 *  17 – 27.5 the globe turns once
 *  27 – 31   back down into the hall
 */

export const LOOP = 32;

/** Rack layout (metres, hall floor at y = 0): rows of racks along x, aisles along z. */
export const RACK = { width: 0.6, height: 2.1, depth: 1.0, pitch: 0.75, rowGap: 2.1 } as const;

export function hostPosition(host: Pick<Host, "row" | "col">): [number, number] {
  return [(host.col - (COLS - 1) / 2) * RACK.pitch, (host.row - (ROWS - 1) / 2) * RACK.rowGap];
}

/** Hall extent along x (where the filter planes sweep). */
export const HALL_X = ((COLS - 1) / 2) * RACK.pitch + RACK.width;

export interface Vm extends VmRequest {
  name: string;
}

/** One VM per round, different shapes so different hosts win. */
export const VMS: Vm[] = [
  { name: "vm-web-01", cpu: 16, ram: 64 },
  { name: "vm-db-02", cpu: 32, ram: 384 },
  { name: "vm-ci-03", cpu: 48, ram: 128 },
];

/** The filters, in the order their planes sweep. */
export const FILTERS: { reason: Rejection; label: string }[] = [
  { reason: "maintenance", label: "Filter by maintenance" },
  { reason: "cpu", label: "Filter by free vCPU" },
  { reason: "ram", label: "Filter by free RAM" },
];
const FILTER_START = 2.5;
const FILTER_LENGTH = 1.35;

export interface Round {
  index: number;
  vm: Vm;
  hosts: Host[];
  decision: Decision;
}

const rounds = new Map<number, Round>();

/** The hall, the VM and Cortex's decision for round `index` (cached). */
export function roundOf(index: number): Round {
  const known = rounds.get(index);
  if (known) return known;
  const vm = VMS[index % VMS.length] as Vm;
  const hosts = createHosts(2505 + index * 17);
  const round = { index, vm, hosts, decision: decide(hosts, vm) };
  rounds.set(index, round);
  if (rounds.size > 8) rounds.delete(rounds.keys().next().value as number);
  return round;
}

/** Once the VM is placed, the hall goes back to normal before the camera rises. */
const reset = (s: number) => 1 - smoothstep(12.8, 13.8, s);

/** Which filter's plane is sweeping, and where it is (x), or null. */
export function filterPlane(s: number): { index: number; x: number } | null {
  const t = (s - FILTER_START) / FILTER_LENGTH;
  if (t < 0 || t >= FILTERS.length) return null;
  const index = Math.floor(t);
  const local = t - index;
  return { index, x: -HALL_X - 0.6 + local * 2 * (HALL_X + 0.6) };
}

/** 0..1: how far `host` has been filtered out at second `s` (0 for hosts that pass). */
export function rejection(round: Round, host: Host, s: number): number {
  const reason = round.decision.rejected.get(host.id);
  if (!reason) return 0;
  const f = FILTERS.findIndex((x) => x.reason === reason);
  const start = FILTER_START + f * FILTER_LENGTH;
  const [x] = hostPosition(host);
  // the plane reaches the host at this second
  const reach = start + ((x + HALL_X + 0.6) / (2 * (HALL_X + 0.6))) * FILTER_LENGTH;
  return smoothstep(reach - 0.05, reach + 0.25, s) * reset(s);
}

/** 0..1 height of a host's score column (its score times how far weighing has come). */
export function column(round: Round, host: Host, s: number): number {
  const score = round.decision.scores.get(host.id);
  if (score === undefined) return 0;
  // relative to the field: the best host gets the full column, the worst a stub
  const all = [...round.decision.scores.values()];
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const rank = hi > lo ? (score - lo) / (hi - lo) : 1;
  return (0.12 + 0.88 * rank) * smoothstep(7, 9, s) * (1 - smoothstep(12.5, 14, s)) * reset(s);
}

/** The VM's flight into the winner (0 above the hall … 1 inside the host). */
export const flight = (s: number) => smoothstep(9.6, 11.2, s) * reset(s);
/** The VM request taking shape. */
export const request = (s: number) => smoothstep(0.2, 2, s) * (1 - smoothstep(11, 11.4, s)) * reset(s);
/** Seconds since the VM landed (for the pulse through the hall); negative before. */
export const pulse = (s: number) => s - 11.2;

/** 0 in the hall … 1 at the whole globe. */
export function zoom(s: number): number {
  if (s < 13.5) return 0;
  if (s < 18) return smoothstep(13.5, 18, s);
  if (s < 27) return 1;
  if (s < 31) return 1 - smoothstep(27, 31, s);
  return 0;
}

/** The globe's turn about its axis (radians): one full turn while far out. */
export const spin = (s: number) => Math.PI * 2 * smoothstep(17, 27.5, s);

export interface CloudState {
  s: number;
  round: Round;
  zoom: number;
}

export function cloudAt(t: number, reducedMotion = false): CloudState {
  if (reducedMotion) return { s: 10.5, round: roundOf(0), zoom: 0 };
  const time = Math.max(0, t);
  const index = Math.floor(time / LOOP);
  const s = time - index * LOOP;
  return { s, round: roundOf(index), zoom: zoom(s) };
}
