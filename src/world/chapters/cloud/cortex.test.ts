import { describe, expect, it } from "vitest";
import { allocation, COLS, createHosts, decide, DEFAULT_REQUEST, place, reject, ROWS, score } from "./cortex";

describe("cortex toy scheduler", () => {
  const hosts = createHosts();

  it("builds a deterministic hall", () => {
    expect(hosts).toHaveLength(ROWS * COLS);
    expect(createHosts()).toEqual(hosts);
    expect(hosts[0]?.id).toBe("A-01");
  });

  it("filters hosts that violate hard constraints", () => {
    const d = decide(hosts, DEFAULT_REQUEST);
    expect(d.rejected.size).toBeGreaterThan(5);
    expect(d.scores.size).toBeGreaterThan(5);
    expect(d.rejected.size + d.scores.size).toBe(hosts.length);
    for (const [id] of d.scores)
      expect(
        reject(
          hosts.find((h) => h.id === id)!,
          DEFAULT_REQUEST,
        ),
      ).toBeNull();
  });

  it("picks the best scoring host", () => {
    const d = decide(hosts, DEFAULT_REQUEST);
    const best = Math.max(...d.scores.values());
    expect(d.scores.get(d.chosen!)).toBe(best);
  });

  it("prefers emptier hosts", () => {
    const base = {
      id: "x",
      row: 0,
      col: 0,
      az: "a" as const,
      cpuTotal: 128,
      ramTotal: 1024,
      maintenance: false,
    };
    const empty = score({ ...base, cpuUsed: 10, ramUsed: 100 }, DEFAULT_REQUEST);
    const busy = score({ ...base, cpuUsed: 100, ramUsed: 800 }, DEFAULT_REQUEST);
    expect(empty).toBeGreaterThan(busy);
  });

  it("raises allocation when placing and eventually runs out", () => {
    let h = hosts;
    const before = allocation(h);
    let placed = 0;
    for (let i = 0; i < 500; i++) {
      const d = decide(h, DEFAULT_REQUEST);
      if (!d.chosen) break;
      h = place(h, d.chosen, DEFAULT_REQUEST);
      placed++;
    }
    expect(allocation(h)).toBeGreaterThan(before);
    expect(placed).toBeGreaterThan(10);
    expect(decide(h, DEFAULT_REQUEST).chosen).toBeNull();
  });
});
