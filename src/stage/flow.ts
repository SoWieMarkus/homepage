import { smoothstep } from "./lib/ease";

/**
 * Where the stage is between two scenes. `from === to` means it rests on a
 * scene; otherwise a transition runs from `from` to `to`, `t` going 0 → 1.
 * Scenes are indices into SCENES.
 */
export interface Flow {
  from: number;
  to: number;
  t: number;
}

export const rest = (scene: number): Flow => ({ from: scene, to: scene, t: 1 });
export const resting = (f: Flow) => f.from === f.to;

/**
 * One tick of the stage clock. Scrolling only moves `target`; transitions
 * always play at their own speed. Going back mid-transition reverses it in
 * place; a target further on queues up and this leg plays faster, so fast
 * scrolling never leaves you waiting.
 */
export function advance(flow: Flow, target: number, dt: number, duration: number): Flow {
  if (resting(flow)) {
    return target === flow.to ? flow : { from: flow.to, to: target, t: 0 };
  }
  if (target === flow.from) return { from: flow.to, to: flow.from, t: 1 - flow.t };
  const speed = target === flow.to ? 1 : 2.2;
  const t = flow.t + (dt * speed) / duration;
  return t >= 1 ? rest(flow.to) : { ...flow, t };
}

/** How solid scene `i` is right now (0 hidden … 1 fully there). */
export function solidPresence(flow: Flow, i: number): number {
  if (resting(flow)) return i === flow.to ? 1 : 0;
  if (i === flow.from) return 1 - smoothstep(0.04, 0.22, flow.t);
  if (i === flow.to) return smoothstep(0.8, 0.98, flow.t);
  return 0;
}

/** Opacity of the travelling point cloud. */
export function pointsPresence(flow: Flow): number {
  if (resting(flow)) return 0;
  return smoothstep(0, 0.1, flow.t) * (1 - smoothstep(0.9, 1, flow.t));
}

/** Eased camera blend between the two scenes' poses. */
export const cameraBlend = (flow: Flow) => (resting(flow) ? 1 : smoothstep(0.12, 0.88, flow.t));

/**
 * Index of the scene whose section the reader has scrolled into: the last
 * section whose top has passed `line` (px from the viewport top).
 */
export function sectionAt(tops: readonly number[], line: number): number {
  let index = 0;
  for (let i = 1; i < tops.length; i++) if ((tops[i] ?? Infinity) <= line) index = i;
  return index;
}

/**
 * The scene to show while scrolling: going down, a section takes over once
 * its top rises past `down` (low on the screen); going back up, it lets go
 * as soon as its top sinks past `up` (higher on the screen), so the way back
 * starts about as early as the way forward did. Lines are px from the
 * viewport top.
 */
export function sectionWhileScrolling(
  tops: readonly number[],
  current: number,
  direction: 1 | -1,
  lines: { down: number; up: number },
): number {
  return direction > 0
    ? Math.max(current, sectionAt(tops, lines.down))
    : Math.min(current, sectionAt(tops, lines.up));
}
