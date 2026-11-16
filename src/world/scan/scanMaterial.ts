import { Color, Vector3, type Material } from "three";

/** Uniforms shared by every material of one <Twin>. */
export interface ScanUniforms {
  /** Sweep direction (unit vector, world space). */
  uScanDir: { value: Vector3 };
  /** Front position along uScanDir for solids and for wireframes. */
  uSolidFront: { value: number };
  uWireFront: { value: number };
  /** +1: visible behind the front (building), -1: visible ahead of it (dismantling). */
  uScanSign: { value: number };
  /** Width of the glowing band and the ragged edge, in world units. */
  uScanBand: { value: number };
  /** Voxel size of the dissolve pattern, in world units. */
  uScanCell: { value: number };
  uScanAccent: { value: Color };
}

export function createScanUniforms(accent: string): ScanUniforms {
  return {
    uScanDir: { value: new Vector3(0, 1, 0) },
    uSolidFront: { value: 0 },
    uWireFront: { value: 0 },
    uScanSign: { value: 1 },
    uScanBand: { value: 0.1 },
    uScanCell: { value: 0.02 },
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
uniform float uScanCell;
uniform vec3 uScanAccent;

float scanHash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
`;

// Distance from the front into the visible side. A voxel hash makes the edge
// look like the object is being digitised cell by cell.
const fragmentClip = /* glsl */ `
#include <clipping_planes_fragment>
float scanDist = dot(vScanPos, uScanDir);
float scanEdge = uScanSign * (SCAN_FRONT - scanDist);
float scanJitter = scanHash(floor(vScanPos / uScanCell)) - 0.5;
if (scanEdge + scanJitter * uScanBand * 0.6 < 0.0) discard;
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
 * Where the fronts sit for a reveal value, given the object's extent
 * [min, max] along the sweep direction.
 * Building: the wireframe leads, the solid follows.
 * Dismantling: the solid goes first, then the wireframe.
 */
export function scanFronts(
  reveal: number,
  exiting: boolean,
  min: number,
  max: number,
  band: number,
): { solid: number; wire: number; plane: number; intensity: number } {
  const smooth = (a: number, b: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const from = min - band;
  const span = max - min + 2 * band;
  // sweep: 0..1 progress of the plane across the object
  const sweep = exiting ? 1 - reveal : reveal;
  const lead = smooth(0, 0.6, sweep);
  const trail = smooth(0.4, 1, sweep);
  const wire = exiting ? trail : lead;
  const solid = exiting ? lead : trail;
  return {
    solid: from + span * solid,
    wire: from + span * wire,
    // the visible scan plane rides on the leading front
    plane: from + span * lead,
    intensity: Math.sin(Math.PI * lead),
  };
}
