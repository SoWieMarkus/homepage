import type { Camera, Vector3 } from "three";
import styles from "./Hud.module.css";

/*
 * Small labels over the stage, each pinned to a point in the 3D scene (what
 * the gaze model sees, live values of the twin, parts of the nacelle). Plain
 * DOM outside the canvas; scenes move them from inside their frame loop.
 */

let layer: HTMLDivElement | null = null;

/** A label: its text and an optional little bar chart after the last line. */
interface Label {
  el: HTMLDivElement;
  text: HTMLSpanElement;
  bars: HTMLSpanElement;
}

const labels = new Map<string, Label>();

export function HudLayer() {
  return (
    <div
      aria-hidden="true"
      ref={(node) => {
        // a new container (remount): drop the labels of the old one, DOM and all,
        // so none of them is left frozen on screen
        if (!node || node === layer) return;
        for (const l of labels.values()) l.el.remove();
        labels.clear();
        layer = node;
      }}
    />
  );
}

function label(id: string): Label | null {
  const known = labels.get(id);
  if (known) return known;
  if (!layer) return null;
  const el = document.createElement("div");
  el.className = `mono ${styles.hud}`;
  const text = document.createElement("span");
  const bars = document.createElement("span");
  bars.className = styles.bars ?? "";
  el.append(text, bars);
  layer.append(el);
  const l = { el, text, bars };
  labels.set(id, l);
  return l;
}

/** Draw `levels` (0..1) as bars; real boxes, since block glyphs (▁…█) aren't in the font. */
function setBars(bars: HTMLSpanElement, levels: readonly number[] | undefined) {
  const n = levels?.length ?? 0;
  bars.hidden = n === 0;
  while (bars.childElementCount < n) bars.append(document.createElement("i"));
  while (bars.childElementCount > n) bars.lastElementChild?.remove();
  for (let i = 0; i < n; i++) {
    const bar = bars.children[i] as HTMLElement;
    const h = `${Math.round(Math.max(0.08, Math.min(1, levels![i]!)) * 100)}%`;
    if (bar.style.height !== h) bar.style.height = h;
  }
}

export interface HudOptions {
  /** which label (several can be on screen at once) */
  id?: string;
  /** turns the label green ("it works") */
  hit?: boolean;
  /** centred above or below the point, or starting right of it */
  anchor?: "above" | "below" | "right";
  /** a little bar chart (levels 0..1) after the text */
  bars?: readonly number[];
}

/** Show `text` at world point `at` (opacity 0 hides it). */
export function showHud(
  at: Vector3,
  camera: Camera,
  size: { width: number; height: number },
  text: string,
  opacity: number,
  { id = "main", hit = false, anchor = "above", bars }: HudOptions = {},
) {
  const l = label(id);
  if (!l) return;
  const { el } = l;
  el.style.opacity = String(opacity);
  if (opacity < 0.01) return;
  el.dataset.hit = String(hit);
  if (l.text.textContent !== text) l.text.textContent = text;
  setBars(l.bars, bars);
  const p = at.clone().project(camera);
  // keep the whole label on screen, a gutter away from the edges
  const w = el.offsetWidth;
  const gutter = 12;
  const px = ((p.x + 1) / 2) * size.width;
  const left = anchor === "right" ? px + 8 : px - w / 2;
  const x = Math.min(size.width - w - gutter, Math.max(gutter, left));
  const y = Math.max(el.offsetHeight + 64, ((1 - p.y) / 2) * size.height);
  const lift = anchor === "above" ? "-100%" : anchor === "below" ? "0%" : "-50%";
  el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translateY(${lift})`;
}
