import type { Object3D } from "three";
import { create } from "zustand";
import type { Reveal } from "../../story/progress";

export interface LabelEntry {
  id: number;
  text: string;
  align: "left" | "right";
  /** Anchor in the scene; its world position is projected every frame. */
  anchor: Object3D;
  reveal: () => Reveal;
  /** DOM node, set by the overlay once rendered. */
  el?: HTMLDivElement | null;
}

interface LabelStore {
  labels: LabelEntry[];
  add: (entry: LabelEntry) => void;
  remove: (id: number) => void;
}

/**
 * Labels are declared inside the 3D scene but rendered as plain DOM in an
 * overlay next to the canvas (crisp text, no extra React roots).
 */
export const useLabels = create<LabelStore>((set) => ({
  labels: [],
  add: (entry) => set((s) => ({ labels: [...s.labels, entry] })),
  remove: (id) => set((s) => ({ labels: s.labels.filter((l) => l.id !== id) })),
}));

let nextId = 0;
export const labelId = () => ++nextId;
