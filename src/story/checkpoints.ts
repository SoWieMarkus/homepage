import { chapters, chapterWeights } from "../content/story";
import { storyOffset } from "./progress";

/*
 * Places where the story comes to rest. One scroll gesture (however long)
 * travels to the next one and plays the animation in between on its own.
 * Progress values come from the chapters' timing windows (see rig.ts,
 * wind/geo.ts, cloud/timing.ts); the tests check they sit where they should.
 */

export type CheckpointId = "top" | "apps" | "shoulder" | "look" | "lab" | "park" | "hall" | "globe" | "cv";

export interface Checkpoint {
  id: CheckpointId;
  /** Story progress, or the page top / the start of the CV. */
  at: number | "top" | "cv";
  /** Seconds the trip to this checkpoint takes. */
  duration: number;
}

export const checkpoints: readonly Checkpoint[] = [
  { id: "top", at: "top", duration: 1.4 },
  // the phone pulled back far enough to read the apps
  { id: "apps", at: 0.5, duration: 1.6 },
  // over the rider's shoulder: the phone on the handlebar mid-picture
  { id: "shoulder", at: 1.16, duration: 3.2 },
  // the light turned green; through the rider's eyes, free to look around
  { id: "look", at: 1.43, duration: 2.8 },
  // the twin lab: face landmarks and gaze
  { id: "lab", at: 1.88, duration: 2.8 },
  // the green wave carried us to the wind farm (hover the turbines)
  { id: "park", at: 2.75, duration: 5 },
  // the data hall with the Cortex console
  { id: "hall", at: 3.42, duration: 4 },
  // the turning globe
  { id: "globe", at: 4, duration: 4 },
  { id: "cv", at: "cv", duration: 1.6 },
];

/** Height of the fixed header; the CV lands right below it. */
export const HEADER_OFFSET = 56;

/** Checkpoint each rail mark jumps to (one per chapter, then the CV). */
const chapterStops: Record<string, CheckpointId> = {
  android: "apps",
  thesis: "shoulder",
  twins: "park",
  cloud: "hall",
};

export function chapterCheckpoint(index: number): CheckpointId {
  return chapterStops[chapters[index]?.id ?? ""] ?? "cv";
}

/** Document Y of a checkpoint. */
export function checkpointY(cp: Checkpoint, story: HTMLElement, cvId: string): number {
  if (cp.at === "top") return 0;
  if (cp.at === "cv") {
    const cv = document.getElementById(cvId);
    return cv ? cv.getBoundingClientRect().top + window.scrollY - HEADER_OFFSET : 0;
  }
  const rect = story.getBoundingClientRect();
  return (
    rect.top + window.scrollY + storyOffset(cp.at, chapterWeights) * rect.height - window.innerHeight / 2
  );
}

/** Tolerance (px) within which we count as standing on a checkpoint. */
export const ON_CHECKPOINT = 2;

/**
 * Index of the checkpoint one step from `y` in direction `dir`: the first
 * one strictly beyond the current position, so a step from anywhere in
 * between (after free scrolling) never jumps back. null past either end.
 */
export function stepTarget(ys: readonly number[], y: number, dir: 1 | -1): number | null {
  if (dir > 0) {
    const i = ys.findIndex((v) => v > y + ON_CHECKPOINT);
    return i < 0 ? null : i;
  }
  const i = ys.findLastIndex((v) => v < y - ON_CHECKPOINT);
  return i < 0 ? null : i;
}

/** Index of the checkpoint we are standing on, if any. */
export function checkpointAt(ys: readonly number[], y: number): number | null {
  const i = ys.findIndex((v) => Math.abs(v - y) <= ON_CHECKPOINT);
  return i < 0 ? null : i;
}

export const easeInOutSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;
