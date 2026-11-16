export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

export const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

/**
 * Story progress in chapter units: chapter i spans [i, i + 1), however long
 * its section is (`weights` are the relative section lengths).
 * Measured at the viewport's vertical center, so a chapter starts when its
 * section reaches the middle of the screen.
 */
export function storyProgress(
  scrollY: number,
  storyTop: number,
  storyHeight: number,
  viewport: number,
  weights: readonly number[],
): number {
  const total = weights.reduce((a, w) => a + w, 0);
  if (storyHeight <= 0 || total <= 0) return 0;
  // position along the story, in weight units
  let y = ((scrollY + viewport / 2 - storyTop) / storyHeight) * total;
  if (y <= 0) return 0;
  for (const [i, w] of weights.entries()) {
    if (y < w) return i + y / w;
    y -= w;
  }
  return weights.length;
}

/** Inverse of storyProgress: where progress p sits along the story (0..1 of its height). */
export function storyOffset(p: number, weights: readonly number[]): number {
  const total = weights.reduce((a, w) => a + w, 0);
  if (total <= 0) return 0;
  const clamped = Math.min(weights.length, Math.max(0, p));
  const whole = Math.floor(clamped);
  let y = weights.slice(0, whole).reduce((a, w) => a + w, 0);
  if (whole < weights.length) y += (clamped - whole) * (weights[whole] ?? 0);
  return y / total;
}

/**
 * Opacity of a chapter's text panel: fades in as the chapter starts and out
 * before the next one, so two panels never overlap. The last panel stays.
 */
export function panelOpacity(p: number, index: number, count: number): number {
  const fadeIn = index === 0 ? 1 : smoothstep(index - 0.05, index + 0.12, p);
  const fadeOut = index === count - 1 ? 0 : smoothstep(index + 0.78, index + 0.92, p);
  return fadeIn * (1 - fadeOut);
}

/** Half width of the scan transition around each chapter boundary. */
export const TRANSITION = 0.14;

export interface Reveal {
  /** 0 = gone, 1 = fully built. */
  value: number;
  /** true while the chapter is being dismantled (scan runs forward). */
  exiting: boolean;
}

/**
 * How far chapter `index` is built at progress `p`.
 * The first chapter is built from the start; the last one never dismantles
 * (it becomes the backdrop of the CV).
 */
export function chapterReveal(p: number, index: number, count: number, reducedMotion = false): Reveal {
  const w = reducedMotion ? 1e-4 : TRANSITION;
  const enter = index === 0 ? 1 : smoothstep(index - w, index + w, p);
  const exit = index === count - 1 ? 0 : smoothstep(index + 1 - w, index + 1 + w, p);
  const exiting = p > index + 0.5;
  return { value: exiting ? 1 - exit : enter, exiting };
}
