import { smoothstep } from "../../../story/progress";

/*
 * Progress windows for chapter 4 (spans 3..4): fly from the wind farm to the
 * data hall at Walldorf, play with Cortex, then pull out to the globe with
 * all regions linked up as the finale (and the backdrop of the CV).
 * Kept free of three.js so the story text can read it without loading the world.
 */
export const T = {
  /** the hall and the Cortex console */
  hall: [3.22, 3.3],
  /** leaving the hall */
  leave: [3.56, 3.62],
  /** regions and labels appear as the camera reaches orbit */
  globe: [3.66, 3.78],
  /** arcs draw themselves between the regions */
  links: [3.74, 3.94],
} as const;

const phase = (window: readonly [number, number], p: number) => smoothstep(window[0], window[1], p);

/** 0..1 presence of the globe annotations (markers, labels). */
export const globePresence = (p: number) => phase(T.globe, p);

/** 0..1 presence of the hall interaction. */
export const hallPresence = (p: number) => phase(T.hall, p) * (1 - phase(T.leave, p));
