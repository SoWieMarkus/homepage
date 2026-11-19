import { describe, expect, it } from "vitest";
import { chapters } from "../content/story";
import { labPresence, lookPresence, T as bikeT } from "../world/chapters/bike/rig";
import { hallPresence, T as cloudT } from "../world/chapters/cloud/timing";
import { parkPresence } from "../world/chapters/wind/geo";
import { chapterCheckpoint, checkpointAt, checkpoints, stepTarget } from "./checkpoints";

const at = (id: string) => {
  const cp = checkpoints.find((c) => c.id === id);
  if (!cp || typeof cp.at !== "number") throw new Error(`no story checkpoint ${id}`);
  return cp.at;
};

describe("checkpoints", () => {
  it("run from the top through the story to the CV", () => {
    expect(checkpoints[0]?.at).toBe("top");
    expect(checkpoints.at(-1)?.at).toBe("cv");
    const story = checkpoints.flatMap((c) => (typeof c.at === "number" ? [c.at] : []));
    expect(story).toEqual(story.toSorted((a, b) => a - b));
    for (const p of story) expect(p).toBeGreaterThanOrEqual(0);
    for (const p of story) expect(p).toBeLessThanOrEqual(chapters.length);
  });

  it("rest where each scene is fully there", () => {
    expect(at("shoulder")).toBeGreaterThanOrEqual(bikeT.phoneView[1]);
    expect(at("shoulder")).toBeLessThan(bikeT.look[0]);
    expect(at("look")).toBeGreaterThanOrEqual(bikeT.signal[0]);
    expect(lookPresence(at("look"))).toBe(1);
    expect(labPresence(at("lab"))).toBe(1);
    expect(parkPresence(at("park"))).toBeGreaterThan(0.5);
    expect(hallPresence(at("hall"))).toBe(1);
    expect(at("globe")).toBeGreaterThanOrEqual(cloudT.spin[1]);
  });

  it("give every rail mark a stop", () => {
    const ids = checkpoints.map((c) => c.id);
    for (let i = 0; i <= chapters.length; i++) expect(ids).toContain(chapterCheckpoint(i));
    expect(chapterCheckpoint(chapters.length)).toBe("cv");
  });
});

describe("stepTarget", () => {
  const ys = [0, 100, 300, 700];

  it("steps one checkpoint from a checkpoint", () => {
    expect(stepTarget(ys, 100, 1)).toBe(2);
    expect(stepTarget(ys, 100, -1)).toBe(0);
    expect(stepTarget(ys, 101, 1)).toBe(2);
  });

  it("goes to the next one in the direction from in between", () => {
    expect(stepTarget(ys, 200, 1)).toBe(2);
    expect(stepTarget(ys, 200, -1)).toBe(1);
  });

  it("stops at the ends", () => {
    expect(stepTarget(ys, 700, 1)).toBeNull();
    expect(stepTarget(ys, 0, -1)).toBeNull();
    expect(stepTarget(ys, 900, 1)).toBeNull();
  });

  it("knows when it stands on a checkpoint", () => {
    expect(checkpointAt(ys, 301)).toBe(2);
    expect(checkpointAt(ys, 250)).toBeNull();
  });
});
