import { mulberry32 } from "../../lib/random";

/*
 * A toy version of what Cortex does: given a VM request, filter out hosts
 * that violate hard constraints, weigh the rest by live metrics, and place
 * the VM on the best one. Pure functions; the 3D hall and the console only
 * visualise the result.
 */

export type Az = "a" | "b" | "c";

export interface Host {
  id: string;
  row: number;
  col: number;
  az: Az;
  cpuTotal: number;
  cpuUsed: number;
  ramTotal: number;
  ramUsed: number;
  maintenance: boolean;
}

export interface VmRequest {
  cpu: number;
  ram: number;
}

export const DEFAULT_REQUEST: VmRequest = { cpu: 16, ram: 64 };

export type Rejection = "maintenance" | "cpu" | "ram";

export interface Decision {
  /** hosts that passed the hard constraints, with their score (0..1) */
  scores: Map<string, number>;
  rejected: Map<string, Rejection>;
  chosen: string | null;
}

export const ROWS = 6;
export const COLS = 10;
const ROW_NAMES = "ABCDEF";

/** A hall full of hosts (one per rack, for the picture), deterministic. */
export function createHosts(seed = 2505): Host[] {
  const rand = mulberry32(seed);
  const hosts: Host[] = [];
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const cpuTotal = 128;
      const ramTotal = 1024;
      hosts.push({
        id: `${ROW_NAMES[row]}-${String(col + 1).padStart(2, "0")}`,
        row,
        col,
        az: (["a", "b", "c"] as const)[Math.floor(row / 2)] ?? "a",
        cpuTotal,
        cpuUsed: Math.round(cpuTotal * (0.35 + rand() * 0.62)),
        ramTotal,
        ramUsed: Math.round(ramTotal * (0.4 + rand() * 0.6)),
        maintenance: rand() < 0.08,
      });
    }
  }
  return hosts;
}

/** Hard constraints: a host either can take the VM or it cannot. */
export function reject(host: Host, req: VmRequest): Rejection | null {
  if (host.maintenance) return "maintenance";
  if (host.cpuTotal - host.cpuUsed < req.cpu) return "cpu";
  if (host.ramTotal - host.ramUsed < req.ram) return "ram";
  return null;
}

/**
 * Soft preferences: spread load (prefer emptier hosts) and keep RAM
 * headroom. 0 = worst, 1 = best.
 */
export function score(host: Host, req: VmRequest): number {
  const cpuAfter = (host.cpuUsed + req.cpu) / host.cpuTotal;
  const ramAfter = (host.ramUsed + req.ram) / host.ramTotal;
  return Math.max(0, Math.min(1, 0.55 * (1 - cpuAfter) + 0.45 * (1 - ramAfter)) * 2);
}

export function decide(hosts: readonly Host[], req: VmRequest): Decision {
  const scores = new Map<string, number>();
  const rejected = new Map<string, Rejection>();
  let chosen: string | null = null;
  let best = -1;
  for (const host of hosts) {
    const why = reject(host, req);
    if (why) {
      rejected.set(host.id, why);
      continue;
    }
    const s = score(host, req);
    scores.set(host.id, s);
    if (s > best) {
      best = s;
      chosen = host.id;
    }
  }
  return { scores, rejected, chosen };
}

/** The hall after placing the VM on `id`. */
export function place(hosts: readonly Host[], id: string, req: VmRequest): Host[] {
  return hosts.map((h) =>
    h.id === id ? { ...h, cpuUsed: h.cpuUsed + req.cpu, ramUsed: h.ramUsed + req.ram } : h,
  );
}

/** Share of CPU allocated across the hall (0..1). */
export function allocation(hosts: readonly Host[]): number {
  let used = 0;
  let total = 0;
  for (const h of hosts) {
    used += h.cpuUsed;
    total += h.cpuTotal;
  }
  return total ? used / total : 0;
}
