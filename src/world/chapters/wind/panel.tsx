import { type ThreeEvent, useFrame } from "@react-three/fiber";
import { useCallback, useRef } from "react";
import { Vector3 } from "three";
import { create } from "zustand";
import { storyNow } from "../../../story/store";
import { parkPresence, power, rotorRpm, TURBINE, turbinePositions, windSpeed, worldAt } from "./geo";
import styles from "./panel.module.css";

/*
 * Hovering a turbine shows a small live-data panel, the kind of thing the
 * real twins showed. The panel is DOM next to the canvas; a projector inside
 * the canvas moves it and writes the numbers every frame.
 */

interface PanelStore {
  hovered: number | null;
  set: (index: number | null) => void;
}

export const usePanel = create<PanelStore>((set) => ({
  hovered: null,
  set: (hovered) => set({ hovered }),
}));

/** DOM nodes written by the projector (no React re-render per frame). */
interface PanelNodes {
  root: HTMLDivElement | null;
  title: HTMLElement | null;
  wind: HTMLElement | null;
  power: HTMLElement | null;
  rpm: HTMLElement | null;
  spark: SVGPolylineElement | null;
}

const SPARK = { w: 160, h: 36, samples: 48, step: 0.5 } as const;

function cursor(e: ThreeEvent<PointerEvent>, value: string) {
  const el = e.nativeEvent.target;
  if (el instanceof HTMLElement) el.style.cursor = value;
}

/** Pointer handlers for turbine `index`. */
export function useTurbinePanel(index: number) {
  const onOver = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      if (parkPresence(storyNow().progress) < 0.5) return;
      e.stopPropagation();
      usePanel.getState().set(index);
      cursor(e, "pointer");
    },
    [index],
  );
  const onOut = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      if (usePanel.getState().hovered === index) usePanel.getState().set(null);
      cursor(e, "");
    },
    [index],
  );
  return { onOver, onOut };
}

const anchor = new Vector3();
/** Panel width + leader line + margin to the right edge (px). */
const PANEL_ROOM = 300;

function writePanel(nodes: PanelNodes, index: number, t: number, x: number, y: number, opacity: number) {
  const { root } = nodes;
  if (!root) return;
  root.style.opacity = String(opacity);
  root.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
  const v = windSpeed(t, index);
  if (nodes.title) nodes.title.textContent = `WT-${String(index + 1).padStart(2, "0")} · ONLINE`;
  if (nodes.wind) nodes.wind.textContent = `${v.toFixed(1)} m/s`;
  if (nodes.power) nodes.power.textContent = `${power(v).toFixed(2)} MW`;
  if (nodes.rpm) nodes.rpm.textContent = `${rotorRpm(v).toFixed(1)} rpm`;
  if (nodes.spark) {
    const pts: string[] = [];
    for (let k = 0; k < SPARK.samples; k++) {
      const past = t - (SPARK.samples - 1 - k) * SPARK.step;
      const px = (k / (SPARK.samples - 1)) * SPARK.w;
      const py = SPARK.h - (power(windSpeed(past, index)) / TURBINE.ratedMW) * SPARK.h;
      pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
    }
    nodes.spark.setAttribute("points", pts.join(" "));
  }
}

const nodes: PanelNodes = { root: null, title: null, wind: null, power: null, rpm: null, spark: null };

/** Inside the canvas: positions the panel next to the hovered nacelle. */
export function TurbinePanelProjector() {
  const positions = useRef(turbinePositions());
  useFrame(({ camera, size, clock }) => {
    const index = usePanel.getState().hovered;
    const presence = parkPresence(storyNow().progress);
    const pos = index === null ? undefined : positions.current[index];
    if (!nodes.root) return;
    if (index === null || !pos || presence < 0.01) {
      nodes.root.style.visibility = "hidden";
      return;
    }
    worldAt(pos[0], pos[1], TURBINE.hub + 4, anchor).project(camera);
    nodes.root.style.visibility = "visible";
    const x = (anchor.x * 0.5 + 0.5) * size.width;
    const y = (-anchor.y * 0.5 + 0.5) * size.height;
    // near the right edge (progress rail) the panel opens to the left
    const flip = x > size.width - PANEL_ROOM;
    nodes.root.dataset.flip = String(flip);
    writePanel(nodes, index, clock.elapsedTime, flip ? x - PANEL_ROOM + 24 : x, y, presence);
  });
  return null;
}

/** Outside the canvas: the panel's DOM. */
export function TurbinePanel() {
  return (
    <div
      className={styles.panel}
      ref={(el) => {
        nodes.root = el;
      }}
    >
      <p
        className={styles.title}
        ref={(el) => {
          nodes.title = el;
        }}
      />
      <dl className={styles.rows}>
        <dt>wind</dt>
        <dd
          ref={(el) => {
            nodes.wind = el;
          }}
        />
        <dt>power</dt>
        <dd
          ref={(el) => {
            nodes.power = el;
          }}
        />
        <dt>rotor</dt>
        <dd
          ref={(el) => {
            nodes.rpm = el;
          }}
        />
      </dl>
      <svg className={styles.spark} viewBox={`0 0 ${SPARK.w} ${SPARK.h}`} aria-hidden="true">
        <polyline
          ref={(el) => {
            nodes.spark = el;
          }}
          fill="none"
        />
      </svg>
      <p className={styles.caption}>power · last 24 s</p>
    </div>
  );
}
