import { useFrame } from "@react-three/fiber";
import { type RefObject, useEffect, useRef } from "react";
import type { Group, Material, Object3D } from "three";
import { directorNow } from "./director";
import { type Flow, solidPresence } from "./flow";
import { SCENES } from "./scenes";

/** What the camera does for a scene, for a given viewport. */
export interface View {
  aspect: number;
  /** phone-sized screen: text above or below the scene, not beside it */
  narrow: boolean;
}

export interface CameraPose {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
  /** Where on screen the target sits (0..1 from the top left). */
  frame: [number, number];
}

export interface SceneHandle {
  root: Object3D | null;
  camera: (view: View) => CameraPose;
  /**
   * Custom point cloud for a transition to or from scene `partner`, instead
   * of sampling the meshes (e.g. a scene made of points). null = sample.
   */
  cloud?: (n: number, partner: number) => Float32Array | null;
  /** How solid the scene is, if not the default hand-over (see flow.ts). */
  presence?: (flow: Flow) => number;
}

/** Live camera numbers other parts of the stage scale by. */
export const rig = { distance: 1 };

const fallbackPose: CameraPose = { position: [0, 0, 5], target: [0, 0, 0], fov: 40, frame: [0.5, 0.5] };

/** One slot per scene; scenes fill theirs when they mount. */
export const handles: SceneHandle[] = SCENES.map(() => ({ root: null, camera: () => fallbackPose }));

/** How solid scene `index` is right now. */
export function presenceOf(index: number): number {
  const flow = directorNow().flow;
  const def = handles[index]?.presence;
  return def ? def(flow) : solidPresence(flow, index);
}

/** Visit `root`'s subtree, skipping objects that fade themselves (`userData.selfFade`). */
function traverseFaded(root: Object3D, visit: (o: Object3D) => void) {
  if (root.userData.selfFade) return;
  visit(root);
  for (const child of root.children) traverseFaded(child, visit);
}

/**
 * Register a scene: returns the ref for its root group, and fades the group's
 * materials with the scene's presence (hidden entirely when it is away).
 * A material can fade further on its own with `userData.fade` (0..1); objects
 * with `userData.selfFade` set their opacity themselves (see presenceOf).
 */
export function useScene(index: number, def: Omit<SceneHandle, "root">): RefObject<Group | null> {
  const root = useRef<Group>(null);
  const materials = useRef<{ m: Material; base: number }[] | null>(null);

  useEffect(() => {
    const h = handles[index];
    if (!h) return;
    h.root = root.current;
    h.camera = def.camera;
    h.cloud = def.cloud;
    h.presence = def.presence;
    return () => {
      h.root = null;
    };
  }, [index, def.camera, def.cloud, def.presence]);

  useFrame(() => {
    const g = root.current;
    if (!g) return;
    const flow = directorNow().flow;
    const p = def.presence ? def.presence(flow) : solidPresence(flow, index);
    g.visible = p > 0.001;
    if (!g.visible) return;
    if (!materials.current) {
      const list: { m: Material; base: number }[] = [];
      traverseFaded(g, (o) => {
        const mat = (o as { material?: Material | Material[] }).material;
        for (const m of Array.isArray(mat) ? mat : mat ? [mat] : []) list.push({ m, base: m.opacity });
      });
      materials.current = list;
    }
    for (const { m, base } of materials.current) {
      const fade = (m.userData.fade as number | undefined) ?? 1;
      m.opacity = base * p * fade;
      m.transparent = p * fade < 1 || base < 1;
    }
  });

  return root;
}
