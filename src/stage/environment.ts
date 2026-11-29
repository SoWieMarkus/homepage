export type Quality = "high" | "low";

export function hasWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

export const reducedMotionQuery = () => window.matchMedia("(prefers-reduced-motion: reduce)");

/** Cheaper scenes on small screens and weak devices. */
export function detectQuality(): Quality {
  const small = window.matchMedia("(max-width: 767px)").matches;
  const weak = (navigator.hardwareConcurrency ?? 8) <= 4;
  return small || weak ? "low" : "high";
}

export const narrowQuery = () => window.matchMedia("(max-width: 767px)");
