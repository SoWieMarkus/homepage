import type { Material } from "three";

/*
 * three.js objects are mutable by design and get updated every frame.
 * These helpers keep that mutation out of component bodies, where React's
 * lint rules (rightly) expect immutable values.
 */

export function setOpacity(materials: readonly Material[], opacity: number): void {
  for (const m of materials) m.opacity = opacity;
}
