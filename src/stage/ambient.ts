import type { SceneId } from "./scenes";

/** One chapter's mood: page background, glow behind the scene, accent, point colour. */
export interface Ambient {
  bg: string;
  glow: string;
  accent: string;
  points: string;
}

// Backgrounds stay dark so --ink-faint keeps 4.5:1 everywhere (see the test).
export const AMBIENT: Record<SceneId, Ambient> = {
  // warm night blue, lit by the display
  phone: { bg: "#0b1821", glow: "#2a2c3a", accent: "#ff9d3a", points: "#ffc78f" },
  // dusk at the traffic light
  bike: { bg: "#11131f", glow: "#3b2232", accent: "#5fe08a", points: "#a6f2c0" },
  // morning sky over the fields
  twin: { bg: "#0c1d29", glow: "#24536b", accent: "#ffd25a", points: "#c4e8ff" },
  // indigo server room
  cloud: { bg: "#0a0b1d", glow: "#2a1d5a", accent: "#46e0ff", points: "#a9e4ff" },
  // calm, a muted echo of the cloud
  cv: { bg: "#0b1622", glow: "#142a3b", accent: "#7fcfe6", points: "#9fb8c8" },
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
    glow: mixHex(a.glow, b.glow, t),
    accent: mixHex(a.accent, b.accent, t),
    points: mixHex(a.points, b.points, t),
  };
}

/** Write the ambient into the CSS tokens, so the page UI follows the scene. */
export function applyAmbient(amb: Ambient, root: HTMLElement = document.documentElement): void {
  const [r, g, b] = hexToRgb(amb.accent);
  root.style.setProperty("--bg", amb.bg);
  root.style.setProperty("--glow", amb.glow);
  root.style.setProperty("--accent", amb.accent);
  root.style.setProperty("--accent-soft", `rgb(${r} ${g} ${b} / 0.14)`);
}
