import { describe, expect, it } from "vitest";
import { portraitFov, rail, sampleRail, type CameraKey } from "../world/cameraRail";
import { chapterReveal, panelOpacity, storyOffset, storyProgress, TRANSITION } from "./progress";

// 4 chapters of 1000px each, story starts at 800px, viewport 1000px
const at = (scrollY: number) => storyProgress(scrollY, 800, 4000, 1000, [1, 1, 1, 1]);
// weights 1, 2, 1: sections of 1000, 2000 and 1000 px
const weighted = (y: number) => storyProgress(y, 800, 4000, 1000, [1, 2, 1]);

describe("storyProgress", () => {
  it("starts a chapter when its section reaches the viewport center", () => {
    expect(at(300)).toBe(0);
    expect(at(1300)).toBe(1);
    expect(at(1800)).toBe(1.5);
  });

  it("clamps to [0, count]", () => {
    expect(at(0)).toBe(0);
    expect(at(99_999)).toBe(4);
  });

  it("gives longer chapters more scroll for the same progress", () => {
    expect(weighted(1300)).toBe(1);
    expect(weighted(2300)).toBe(1.5);
    expect(weighted(3300)).toBe(2);
    expect(weighted(3800)).toBe(2.5);
  });

  it("maps progress back to its place in the story", () => {
    const w = [1, 2, 1.3, 1.5];
    for (const p of [0, 0.4, 1, 1.7, 2.2, 3.9, 4]) {
      const y = storyOffset(p, w) * 5800 + 800 - 500;
      expect(storyProgress(y, 800, 5800, 1000, w)).toBeCloseTo(p, 9);
    }
  });
});

describe("chapterReveal", () => {
  it("shows the first chapter from the start", () => {
    expect(chapterReveal(0, 0, 4)).toEqual({ value: 1, exiting: false });
  });

  it("builds a chapter around its start boundary", () => {
    expect(chapterReveal(1 - TRANSITION, 1, 4).value).toBe(0);
    expect(chapterReveal(1, 1, 4).value).toBeCloseTo(0.5);
    expect(chapterReveal(1 + TRANSITION, 1, 4).value).toBe(1);
  });

  it("dismantles a chapter around its end boundary", () => {
    const r = chapterReveal(2, 1, 4);
    expect(r.exiting).toBe(true);
    expect(r.value).toBeCloseTo(0.5);
    expect(chapterReveal(2 + TRANSITION, 1, 4).value).toBe(0);
  });

  it("keeps the last chapter as backdrop", () => {
    expect(chapterReveal(4, 3, 4).value).toBe(1);
  });

  it("swaps instantly with reduced motion", () => {
    expect(chapterReveal(0.99, 1, 4, true).value).toBe(0);
    expect(chapterReveal(1.01, 1, 4, true).value).toBe(1);
  });
});

describe("panelOpacity", () => {
  it("never shows two panels at once", () => {
    for (let p = 0; p <= 4; p += 0.01) {
      const visible = [0, 1, 2, 3].filter((i) => panelOpacity(p, i, 4) > 0.01);
      expect(visible.length).toBeLessThanOrEqual(1);
    }
  });

  it("keeps the current panel fully visible mid-chapter", () => {
    expect(panelOpacity(1.5, 1, 4)).toBe(1);
    expect(panelOpacity(4, 3, 4)).toBe(1);
  });
});

describe("sampleRail", () => {
  const keys: CameraKey[] = [
    { at: 0, position: [0, 0, 0], target: [0, 0, 0], fov: 40 },
    { at: 1, position: [10, 0, 0], target: [0, 10, 0], fov: 60 },
  ];

  it("hits keys exactly and clamps outside", () => {
    expect(sampleRail(keys, -1).position).toEqual([0, 0, 0]);
    expect(sampleRail(keys, 1).position).toEqual([10, 0, 0]);
    expect(sampleRail(keys, 5).fov).toBe(60);
  });

  it("eases between keys", () => {
    const mid = sampleRail(keys, 0.5);
    expect(mid.position[0]).toBeCloseTo(5);
    expect(sampleRail(keys, 0.1).position[0]).toBeLessThan(1);
  });

  it("snaps with reduced motion", () => {
    expect(sampleRail(keys, 0.3, true).position).toEqual([0, 0, 0]);
    expect(sampleRail(keys, 0.7, true).position).toEqual([10, 0, 0]);
  });

  it("has a sorted rail covering the whole story", () => {
    const ats = rail.map((k) => k.at);
    expect(ats).toEqual(ats.toSorted((a, b) => a - b));
    expect(ats[0]).toBe(0);
    expect(ats.at(-1)).toBe(4);
  });
});

describe("portraitFov", () => {
  it("leaves landscape and square screens alone", () => {
    expect(portraitFov(40, 16 / 9)).toBe(40);
    expect(portraitFov(40, 1)).toBe(40);
  });

  it("widens on phones, but only up to a limit", () => {
    const phone = portraitFov(40, 375 / 812);
    expect(phone).toBeGreaterThan(60);
    expect(phone).toBeLessThan(80);
    expect(portraitFov(40, 0.1)).toBeCloseTo(portraitFov(40, 0.3), 5);
  });
});
