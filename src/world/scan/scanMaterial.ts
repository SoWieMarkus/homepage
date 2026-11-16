import { Color, type Material, Vector3 } from "three";
import { type Reveal, smoothstep } from "../../story/progress";

/** Uniforms shared by every material of one <Twin>. */
export interface ScanUniforms {
  /** Sweep direction (unit vector, world space). */
  uScanDir: { value: Vector3 };
  /** Front position along uScanDir for solids and for wireframes. */
  uSolidFront: { value: number };
  uWireFront: { value: number };
  /** +1: visible behind the front (building), -1: visible ahead of it (removing). */
  uScanSign: { value: number };
  /** Width of the glowing band, in world units. */
  uScanBand: { value: number };
  uScanAccent: { value: Color };
}

export function createScanUniforms(accent: string): ScanUniforms {
  return {
    uScanDir: { value: new Vector3(0, 1, 0) },
    uSolidFront: { value: 0 },
    uWireFront: { value: 0 },
    uScanSign: { value: 1 },
    uScanBand: { value: 0.1 },
    uScanAccent: { value: new Color(accent) },
  };
}

const vertexHead = /* glsl */ `
varying vec3 vScanPos;
`;

const vertexBody = /* glsl */ `
#include <project_vertex>
{
  vec4 scanP = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    scanP = instanceMatrix * scanP;
  #endif
  vScanPos = (modelMatrix * scanP).xyz;
}
`;

const fragmentHead = /* glsl */ `
varying vec3 vScanPos;
uniform vec3 uScanDir;
uniform float uSolidFront;
uniform float uWireFront;
uniform float uScanSign;
uniform float uScanBand;
uniform vec3 uScanAccent;
`;

// A clean cut at the scan front: no dissolving, the plane simply converts
// what it passes.
const fragmentClip = /* glsl */ `
#include <clipping_planes_fragment>
float scanDist = dot(vScanPos, uScanDir);
float scanEdge = uScanSign * (SCAN_FRONT - scanDist);
if (scanEdge < 0.0) discard;
`;

const fragmentGlow = /* glsl */ `
#include <opaque_fragment>
float scanGlow = 1.0 - smoothstep(0.0, uScanBand, scanEdge);
gl_FragColor.rgb = mix(gl_FragColor.rgb, uScanAccent, scanGlow * SCAN_GLOW);
`;

export type ScanKind = "solid" | "wire";

/** Patch a built-in material so it takes part in the scan transition. */
export function applyScan(material: Material, uniforms: ScanUniforms, kind: ScanKind): void {
  if (material.userData.scan) return;
  material.userData.scan = kind;

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.defines = {
      ...shader.defines,
      SCAN_FRONT: kind === "solid" ? "uSolidFront" : "uWireFront",
      SCAN_GLOW: kind === "solid" ? "0.65" : "0.95",
    };
    shader.vertexShader = vertexHead + shader.vertexShader.replace("#include <project_vertex>", vertexBody);
    shader.fragmentShader =
      fragmentHead +
      shader.fragmentShader
        .replace("#include <clipping_planes_fragment>", fragmentClip)
        .replace("#include <opaque_fragment>", fragmentGlow);
  };
  material.customProgramCacheKey = () => `scan-${kind}`;
  material.needsUpdate = true;
}

/**
 * What a twin shows right now. `solid` and `wire` are how far each front has
 * swept across the object (0 = at the start, 1 = past the end).
 * sign +1: the part behind the front is visible (things appear),
 * sign −1: the part ahead of it is visible (things are removed).
 */
export interface ScanState {
  sign: 1 | -1;
  solid: number;
  wire: number;
  /** Opacity of the wireframe edges (0 hides them). */
  wireOpacity: number;
}

/** Fully built: solid with subtle blueprint edges. */
export const SOLID: ScanState = { sign: 1, solid: 1, wire: 1, wireOpacity: 0.35 };

/** Build/dismantle driven by a chapter reveal (used by the placeholder chapters). */
export function fromReveal({ value, exiting }: Reveal): ScanState {
  if (exiting) {
    const sweep = 1 - value;
    return { sign: -1, solid: smoothstep(0, 0.6, sweep), wire: smoothstep(0.4, 1, sweep), wireOpacity: 0.75 };
  }
  return { sign: 1, solid: smoothstep(0.4, 1, value), wire: smoothstep(0, 0.6, value), wireOpacity: 0.75 };
}

/** Whether anything of the twin is visible in this state. */
export function isVisible(s: ScanState): boolean {
  const solid = s.sign > 0 ? s.solid > 0 : s.solid < 1;
  const wire = (s.sign > 0 ? s.wire > 0 : s.wire < 1) && s.wireOpacity > 0.001;
  return solid || wire;
}

/** Front positions along the sweep axis for an object spanning [min, max]. */
export function scanFronts(
  s: ScanState,
  min: number,
  max: number,
  band: number,
): { solid: number; wire: number; plane: number; intensity: number } {
  const from = min - band;
  const span = max - min + 2 * band;
  // at 0 and 1 the front is out of reach, so the result does not depend on
  // the measured extent (twins can share an extent measured elsewhere)
  const at = (x: number) => (x <= 0 ? -1e9 : x >= 1 ? 1e9 : from + span * x);
  // the visible scan plane rides on whichever front is currently moving
  const moving = s.solid > 0 && s.solid < 1 ? s.solid : s.wire > 0 && s.wire < 1 ? s.wire : 0;
  return {
    solid: at(s.solid),
    wire: at(s.wire),
    plane: from + span * moving,
    intensity: Math.sin(Math.PI * moving),
  };
}
