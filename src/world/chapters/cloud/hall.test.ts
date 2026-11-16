import { Color } from "three";
import { describe, expect, it } from "vitest";
import { createHosts, decide, DEFAULT_REQUEST } from "./cortex";
import { hostMotion } from "./DataCenter";
import { AISLE, colX, facing, rowZ } from "./hall";
import { PHASE_MS } from "./store";

const hosts = createHosts();
const decision = decide(hosts, DEFAULT_REQUEST);
const chosen = decision.chosen!;
const rejected = [...decision.rejected.keys()][0]!;
const scored = [...decision.scores.entries()].toSorted((a, b) => a[1] - b[1]);
const weakest = scored[0]![0];
const motion = () => ({ slide: 0, boost: 1, color: new Color() });

describe("data hall layout", () => {
  it("lands the camera at the head of an aisle, all racks facing the demo camera", () => {
    expect(AISLE.x).toBeLessThan(colX(0));
    expect(AISLE.z).toBeGreaterThan(rowZ(2));
    expect(AISLE.z).toBeLessThan(rowZ(3));
    for (let row = 0; row < 6; row++) expect(facing(row)).toBe(1);
  });
});

describe("servers during a placement", () => {
  it("rest in their racks while idle", () => {
    expect(hostMotion("idle", 0, chosen, null, motion()).slide).toBe(0);
  });

  it("send rejected hosts back in and dark after the filter", () => {
    const end = hostMotion("filter", PHASE_MS.filter, rejected, decision, motion());
    expect(end.slide).toBeLessThan(0.01);
    expect(end.boost).toBeLessThan(0.3);
  });

  it("pull better hosts further out while weighing", () => {
    const strong = hostMotion("weigh", PHASE_MS.weigh, chosen, decision, motion());
    const weak = hostMotion("weigh", PHASE_MS.weigh, weakest, decision, motion());
    expect(strong.slide).toBeGreaterThan(weak.slide);
  });

  it("brings the winner all the way out for the VM, then home again", () => {
    expect(hostMotion("place", PHASE_MS.place * 0.5, chosen, decision, motion()).slide).toBeGreaterThan(0.8);
    expect(hostMotion("place", PHASE_MS.place, chosen, decision, motion()).slide).toBeLessThan(0.01);
    expect(hostMotion("done", 300, chosen, decision, motion()).boost).toBeGreaterThan(1);
  });
});
