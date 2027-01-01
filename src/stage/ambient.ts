import type { SceneId } from "./scenes";

/** One chapter's mood: page background, accent, point colour. */
export interface Ambient {
  bg: string;
  accent: string;
  points: string;
}

// Backgrounds stay dark so --ink-dim keeps 4.5:1 everywhere (see the test).
export const AMBIENT: Record<SceneId, Ambient> = {
  // warm night blue, lit by the display
  phone: { bg: "#0b1821", accent: "#ff9d3a", points: "#ffc78f" },
  // dusk at the traffic light
  bike: { bg: "#11131f", accent: "#5fe08a", points: "#a6f2c0" },
  // morning sky over the fields
  twin: { bg: "#0c1d29", accent: "#ffd25a", points: "#c4e8ff" },
  // indigo server room
  cloud: { bg: "#0a0b1d", accent: "#46e0ff", points: "#a9e4ff" },
  // calm, a muted echo of the cloud
  cv: { bg: "#0b1622", accent: "#7fcfe6", points: "#9fb8c8" },
};

type Rgb = [number, number, number];

export function hexToRgb(hex: string): Rgb {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex([r, g, b]: Rgb): string {
  return `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
}

export function mixHex(a: string, b: string, t: number): string {
  const x = hexToRgb(a);
  const y = hexToRgb(b);
  return rgbToHex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]);
}

export function mixAmbient(from: SceneId, to: SceneId, t: number): Ambient {
  const a = AMBIENT[from];
  const b = AMBIENT[to];
  return {
    bg: mixHex(a.bg, b.bg, t),
    accent: mixHex(a.accent, b.accent, t),
    points: mixHex(a.points, b.points, t),
  };
}

/** Write the ambient into the CSS tokens, so the page UI follows the scene. */
export function applyAmbient(amb: Ambient, root: HTMLElement = document.documentElement): void {
  root.style.setProperty("--bg", amb.bg);
  root.style.setProperty("--accent", amb.accent);
}
