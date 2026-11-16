import { create } from "zustand";
import { allocation, createHosts, type Decision, decide, DEFAULT_REQUEST, type Host, place } from "./cortex";

export type Phase = "idle" | "filter" | "weigh" | "place" | "done";

/** How long each phase of a placement is shown (ms). */
export const PHASE_MS = { filter: 1100, weigh: 1300, place: 1000 } as const;

interface CortexState {
  hosts: Host[];
  phase: Phase;
  decision: Decision | null;
  /** performance.now() when the current phase started */
  phaseStart: number;
  placed: number;
  /** CPU allocation after each placement, for the sparkline */
  history: number[];
  request: () => void;
  reset: () => void;
}

const initialHosts = createHosts();
let timers: number[] = [];

export const useCortex = create<CortexState>((set, get) => ({
  hosts: initialHosts,
  phase: "idle",
  decision: null,
  phaseStart: 0,
  placed: 0,
  history: [allocation(initialHosts)],

  request: () => {
    const { phase, hosts } = get();
    if (phase !== "idle" && phase !== "done") return;
    const decision = decide(hosts, DEFAULT_REQUEST);
    const at = (p: Phase) => set({ phase: p, phaseStart: performance.now() });

    set({ decision });
    at("filter");
    if (!decision.chosen) {
      timers = [window.setTimeout(() => at("done"), PHASE_MS.filter)];
      return;
    }
    const chosen = decision.chosen;
    timers = [
      window.setTimeout(() => at("weigh"), PHASE_MS.filter),
      window.setTimeout(() => at("place"), PHASE_MS.filter + PHASE_MS.weigh),
      window.setTimeout(
        () => {
          const next = place(get().hosts, chosen, DEFAULT_REQUEST);
          set((s) => ({
            hosts: next,
            placed: s.placed + 1,
            history: [...s.history, allocation(next)].slice(-24),
          }));
          at("done");
        },
        PHASE_MS.filter + PHASE_MS.weigh + PHASE_MS.place,
      ),
    ];
  },

  reset: () => {
    for (const t of timers) window.clearTimeout(t);
    timers = [];
    set({
      hosts: initialHosts,
      phase: "idle",
      decision: null,
      phaseStart: 0,
      placed: 0,
      history: [allocation(initialHosts)],
    });
  },
}));
