import { Color } from "three";

/** 3D counterparts of the CSS tokens in styles/tokens.css. */
export const palette = {
  background: "#0b1821",
  /** solid surfaces: pale blueprint paper, lit */
  surface: "#c9d8e0",
  surfaceDark: "#5f7a8a",
  ground: "#10232f",
  body: "#a9bfcb",
  water: "#0e2a3a",
  ink: "#dce7ed",
  /** only for "it works" moments: green light, gaze hits the phone */
  success: "#7bd389",
  /** wireframe twin lines */
  wire: "#8fc1dc",
  grid: "#2a4556",
  gridMajor: "#3b5f74",
  accent: "#ff9d3a",
  accentColor: new Color("#ff9d3a"),
} as const;
