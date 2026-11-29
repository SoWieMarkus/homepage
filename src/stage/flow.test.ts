import { describe, expect, it } from "vitest";
import {
  advance,
  cameraBlend,
  pointsPresence,
  rest,
  resting,
  sectionAt,
  sectionWhileScrolling,
  solidPresence,
} from "./flow";

const D = 2;

describe("flow", () => {
  it("rests until the target moves, then starts a transition", () => {
    expect(advance(rest(0), 0, 0.1, D)).toEqual(rest(0));
    expect(advance(rest(0), 1, 0.1, D)).toEqual({ from: 0, to: 1, t: 0 });
  });

  it("plays at its own speed and lands on the target", () => {
    let f = advance(rest(0), 1, 0, D);
    for (let i = 0; i < 19; i++) f = advance(f, 1, 0.1, D);
    expect(resting(f)).toBe(false);
    f = advance(f, 1, 0.2, D);
    expect(f).toEqual(rest(1));
  });

  it("reverses in place when scrolling back mid-transition", () => {
    const f = advance({ from: 0, to: 1, t: 0.3 }, 0, 0, D);
    expect(f.from).toBe(1);
    expect(f.to).toBe(0);
    expect(f.t).toBeCloseTo(0.7);
  });

  it("speeds up while a further target is queued, then moves on", () => {
    const normal = advance({ from: 0, to: 1, t: 0 }, 1, 0.1, D);
    const queued = advance({ from: 0, to: 1, t: 0 }, 3, 0.1, D);
    expect(queued.t).toBeGreaterThan(normal.t);
    const landed = advance({ from: 0, to: 1, t: 0.99 }, 3, 0.1, D);
    expect(advance(landed, 3, 0, D)).toEqual({ from: 1, to: 3, t: 0 });
  });

  it("hands over solids through the point cloud", () => {
    const start = { from: 0, to: 1, t: 0 };
    const mid = { from: 0, to: 1, t: 0.5 };
    expect(solidPresence(start, 0)).toBe(1);
    expect(solidPresence(mid, 0)).toBe(0);
    expect(solidPresence(mid, 1)).toBe(0);
    expect(pointsPresence(mid)).toBe(1);
    expect(solidPresence(rest(1), 1)).toBe(1);
    expect(pointsPresence(rest(1))).toBe(0);
    expect(cameraBlend(rest(2))).toBe(1);
  });

  it("finds the section the reader is in", () => {
    const tops = [-2000, -400, 300, 1400];
    expect(sectionAt(tops, 400)).toBe(2);
    expect(sectionAt(tops, 200)).toBe(1);
    expect(sectionAt([0, 900, 1800], 400)).toBe(0);
    // the first scene stays until the next section really arrives
    expect(sectionAt([-300, 600, 1500], 400)).toBe(0);
  });

  it("lets go of a section earlier on the way back up", () => {
    const lines = { down: 720, up: 360 };
    // going down: the bike section takes over low on the screen
    expect(sectionWhileScrolling([-200, 700, 1600], 0, 1, lines)).toBe(1);
    expect(sectionWhileScrolling([-100, 800, 1700], 0, 1, lines)).toBe(0);
    // going up: back to the phone once the bike section's top drops below the upper line
    expect(sectionWhileScrolling([-500, 400, 1300], 1, -1, lines)).toBe(0);
    expect(sectionWhileScrolling([-600, 300, 1200], 1, -1, lines)).toBe(1);
    // between the lines, going down keeps or takes the section
    expect(sectionWhileScrolling([-300, 500, 1400], 1, 1, lines)).toBe(1);
    expect(sectionWhileScrolling([-300, 500, 1400], 0, 1, lines)).toBe(1);
  });
});
