import { smoothstep } from "../../../story/progress";

/*
 * Progress windows for chapter 4 (spans 3..4): the wind farm dissolves into a
 * fibre of points that carries it to the data hall at Walldorf, play with
 * Cortex, then rise straight up: Germany first, then the whole globe with all
 * regions linked up, turning on its own as the finale (and the CV's backdrop).
 * Kept free of three.js so the story text can read it without loading the world.
 */
export const T = {
  /** the wind farm dissolves into points again… */
  dissolve: [3.02, 3.06],
  /** …which bundle into a fibre of light and travel to Walldorf… */
  flow: [3.04, 3.22],
  /** (the camera rides along beside the bundle) */
  follow: [3.07, 3.19],
  /** …where the racks grow out of the floor as the points land on them */
  arrive: [3.18, 3.23],
  settle: [3.21, 3.25],
  /** the hall and the Cortex console */
  hall: [3.25, 3.32],
  /** leaving the hall */
  leave: [3.56, 3.62],
  /** straight up over Walldorf: Germany's outline and the German regions first… */
  germany: [3.63, 3.69],
  /** …then the rest of the world's regions as the camera reaches orbit */
  globe: [3.76, 3.84],
  /** arcs draw themselves between the regions */
  links: [3.82, 3.95],
  /** finally the globe starts turning on its own */
  spin: [3.9, 3.98],
} as const;

const phase = (window: readonly [number, number], p: number) => smoothstep(window[0], window[1], p);

/** 0..1 presence of Germany's outline and the German regions. */
export const germanyPresence = (p: number) => phase(T.germany, p);

/** 0..1 how much the globe turns on its own. */
export const spinPresence = (p: number) => phase(T.spin, p);

/** 0..1 presence of the globe annotations (markers, labels). */
export const globePresence = (p: number) => phase(T.globe, p);

/** 0..1 presence of the hall interaction. */
export const hallPresence = (p: number) => phase(T.hall, p) * (1 - phase(T.leave, p));
