import { Color, ShaderMaterial, UniformsLib, UniformsUtils } from "three";
import { palette } from "../../palette";
import { RADIUS, ROUTE, SIGNAL_LEAD } from "./geo";
import { DEPART, MORPH } from "./morph";

/**
 * Points for the city's point cloud. Each vertex's `position` holds land
 * coordinates, not a 3D point: (x, z, random). The shader drapes them on the
 * land sphere, shows only what lies within `uReveal` of the cyclist, lights
 * the advancing front in the accent colour, runs light along the streets like
 * traffic, colours our route by its signals, and hides every point that has
 * already flown off to the wind farm.
 */
export interface CloudOptions {
  color: string;
  /** point size in CSS pixels */
  size: number;
  opacity: number;
  /** metres between light pulses along a street, and their speed (m/s) */
  pulse: { spacing: number; speed: number };
}

/** Land (x, z) plus height → point on the sphere whose top touches the origin. */
export const LAND_GLSL = /* glsl */ `
  const float R = ${RADIUS.toFixed(1)};
  // y written as h·cosφ − 2R·sin²(φ/2) to stay precise near the cyclist
  vec3 drape(vec2 land, float h) {
    float d = length(land);
    float phi = d / R;
    vec2 dir = d > 1e-4 ? land / d : vec2(0.0);
    float r = (R + h) * sin(phi);
    float s = sin(phi * 0.5);
    return vec3(dir.x * r, h * cos(phi) - 2.0 * R * s * s, dir.y * r);
  }
`;

/** GLSL twin of `departure()` in morph.ts. */
const MORPH_GLSL = /* glsl */ `
  const float LEAD = ${MORPH.lead.toFixed(3)};
  const float FLIGHT = ${MORPH.flight.toFixed(3)};
  const vec2 GATE_OUT = vec2(${MORPH.gates[0][0].toFixed(1)}, ${MORPH.gates[0][1].toFixed(1)});
  const vec2 GATE_IN = vec2(${MORPH.gates[1][0].toFixed(1)}, ${MORPH.gates[1][1].toFixed(1)});
  const vec2 DEPART_FROM = vec2(${DEPART.from[0].toFixed(2)}, ${DEPART.from[1].toFixed(2)});
  const vec2 DEPART_DIR = vec2(${DEPART.dir[0].toFixed(5)}, ${DEPART.dir[1].toFixed(5)});
  const float DEPART_EXTENT = ${DEPART.extent.toFixed(1)};
  const float DEPART_JITTER = ${DEPART.jitter.toFixed(3)};
  // when this point leaves the city, in morph progress (0..1): the side
  // facing the wind farm first, then the city peels away behind it
  float departure(vec2 land, float seed) {
    float along = dot(land - DEPART_FROM, DEPART_DIR);
    float order = clamp((DEPART_EXTENT - along) / (2.0 * DEPART_EXTENT), 0.0, 1.0);
    return LEAD * clamp(order * (1.0 - DEPART_JITTER) + seed * DEPART_JITTER, 0.0, 1.0);
  }
`;

const cityVertex = /* glsl */ `
  #include <common>
  #include <fog_pars_vertex>

  attribute float aAlong;
  attribute float aRoute;
  uniform float uReveal;
  uniform float uFront;
  uniform float uTime;
  uniform float uMorph;
  uniform float uSize;
  uniform float uPixelRatio;
  uniform float uPulseSpacing;
  uniform float uPulseSpeed;
  uniform float uRider;
  uniform float uAllGreen;
  varying float vFront;
  varying float vShade;
  varying float vPulse;
  varying float vRoute;
  varying float vGreen;
  varying float vSignal;
  varying float vRider;

  const float LIFT = 0.8;
  const float SIGNAL_SPACING = ${ROUTE.spacing.toFixed(1)};
  const float SIGNAL_LEAD = ${SIGNAL_LEAD.toFixed(1)};
  ${LAND_GLSL}
  ${MORPH_GLSL}

  void main() {
    float seed = position.z;
    vec2 land = position.xy;
    // points that have flown off to the wind farm leave a gap behind
    float gone = step(departure(land, seed), uMorph) * step(1e-4, uMorph);
    // packets of light running along the street
    float wave = fract(aAlong / uPulseSpacing - uTime * uPulseSpeed / uPulseSpacing);
    vPulse = pow(wave, 12.0);

    // our route (aRoute = metres along it, -1 elsewhere): a signal every
    // SIGNAL_SPACING metres. Each stretch shows the signal at its end, which
    // turns green just before the cyclist (uRider) gets there. Elsewhere the
    // traffic turns green once they are through.
    float onRoute = step(0.0, aRoute);
    float at = max(aRoute, 0.0);
    vRoute = onRoute;
    float m = mod(at, SIGNAL_SPACING);
    vSignal = onRoute * (1.0 - smoothstep(4.0, 12.0, min(m, SIGNAL_SPACING - m)));
    float nextSignal = ceil(at / SIGNAL_SPACING) * SIGNAL_SPACING;
    vGreen = mix(uAllGreen, step(nextSignal - SIGNAL_LEAD, uRider), onRoute);
    // the cyclist: a bright dot riding along the route
    vRider = onRoute * (1.0 - smoothstep(5.0, 16.0, abs(aRoute - uRider)));

    float d = length(land);
    float shown = (1.0 - step(uReveal, d)) * (1.0 - gone);
    vFront = shown * (1.0 - smoothstep(0.0, uFront, uReveal - d));
    // a slow shimmer, like a live scan refreshing
    vShade = 0.65 + 0.25 * seed + 0.15 * sin(uTime * (0.8 + 1.7 * seed) + seed * 40.0);

    vec4 mvPosition = modelViewMatrix * vec4(drape(land, LIFT), 1.0);
    gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = shown * uSize * uPixelRatio
      * (1.0 + 0.8 * vFront + 0.7 * vPulse + 0.6 * vRoute + 1.2 * vSignal + 2.6 * vRider);
    #include <fog_vertex>
  }
`;

const cityFragment = /* glsl */ `
  #include <common>
  #include <fog_pars_fragment>

  uniform vec3 uColor;
  uniform vec3 uAccent;
  uniform vec3 uRed;
  uniform vec3 uGreen;
  uniform float uOpacity;
  varying float vFront;
  varying float vShade;
  varying float vPulse;
  varying float vRoute;
  varying float vGreen;
  varying float vSignal;
  varying float vRider;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    if (dot(c, c) > 0.25) discard;
    // traffic pulses: white, then green once the city flows
    vec3 pulse = mix(vec3(1.0), uGreen, vGreen);
    vec3 color = mix(uColor * vShade, pulse, 0.6 * vPulse);
    // our route: red or green by signal section, brighter at the signals
    vec3 route = mix(uRed, uGreen, vGreen) * (0.8 + 0.2 * vShade) + vSignal * 0.35;
    color = mix(color, route, vRoute);
    color = mix(color, vec3(1.0), vRider);
    color = mix(color, uAccent, vFront);
    float alpha = min(1.0, mix(uOpacity, 1.0, max(max(vFront, vPulse), vRoute)));
    gl_FragColor = vec4(color, alpha);
    #include <fog_fragment>
  }
`;

function baseUniforms(color: string, size: number, opacity: number) {
  return UniformsUtils.merge([
    UniformsLib.fog,
    {
      uTime: { value: 0 },
      uMorph: { value: 0 },
      uRed: { value: new Color("#ff4b3a") },
      uGreen: { value: new Color(palette.success) },
      uSize: { value: size },
      uPixelRatio: { value: 1 },
      uColor: { value: new Color(color) },
      uAccent: { value: new Color(palette.accent) },
      uOpacity: { value: opacity },
    },
  ]);
}

export function cloudMaterial({ color, size, opacity, pulse }: CloudOptions): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      ...baseUniforms(color, size, opacity),
      uReveal: { value: 0 },
      uRider: { value: 0 },
      uAllGreen: { value: 0 },
      uFront: { value: 100 },
      uPulseSpacing: { value: pulse.spacing },
      uPulseSpeed: { value: pulse.speed },
    },
    vertexShader: cityVertex,
    fragmentShader: cityFragment,
    fog: true,
    transparent: true,
    depthWrite: false,
  });
}

// --- the stream to the wind farm ------------------------------------------------

const streamVertex = /* glsl */ `
  #include <common>
  #include <fog_pars_vertex>

  attribute vec3 aTarget;
  attribute vec3 aDest;
  attribute float aRoute;
  uniform float uMorph;
  uniform float uSettle;
  uniform float uTime;
  uniform float uSize;
  uniform float uPixelRatio;
  varying float vFlight;
  varying float vShade;
  varying float vRoute;

  const float LIFT = 0.8;
  ${LAND_GLSL}
  ${MORPH_GLSL}

  void main() {
    float seed = position.z;
    vec2 from = position.xy;
    float t = clamp((uMorph - departure(from, seed)) / FLIGHT, 0.0, 1.0);
    float e = t * t * (3.0 - 2.0 * t);
    float arc = sin(3.14159265 * e);

    // follow the land: a curve in land coordinates (so the path bends with
    // the curvature) through both gates, bundling every flight into one
    // stream; it rises in a high arc and braids gently while in the air
    vec2 to = aDest.xy;
    float u = 1.0 - e;
    vec2 land = u * u * u * from + 3.0 * u * u * e * GATE_OUT + 3.0 * u * e * e * GATE_IN + e * e * e * to;
    vec2 path = to - from;
    float dist = length(path);
    vec2 side = dist > 1e-3 ? vec2(-path.y, path.x) / dist : vec2(0.0);
    float braid = sin(e * 9.0 + seed * 60.0 + uTime * 0.7);
    land += side * braid * arc * 70.0;
    float h = mix(LIFT, aDest.z, e) + arc * (0.1 * dist + 40.0 * cos(e * 7.0 + seed * 90.0));
    vec3 p = mix(drape(land, h), aTarget, smoothstep(0.82, 1.0, t));

    float shown = step(1e-4, t) * (1.0 - uSettle);
    vFlight = arc;
    vRoute = step(0.0, aRoute);
    vShade = 0.75 + 0.25 * seed;

    vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = shown * uSize * uPixelRatio * (1.0 + 0.6 * arc);
    #include <fog_vertex>
  }
`;

const streamFragment = /* glsl */ `
  #include <common>
  #include <fog_pars_fragment>

  uniform vec3 uColor;
  uniform vec3 uAccent;
  uniform vec3 uGreen;
  uniform float uOpacity;
  varying float vFlight;
  varying float vShade;
  varying float vRoute;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    if (dot(c, c) > 0.25) discard;
    // glow in the accent colour while in the air (our route stays green), settle into twin blue
    vec3 base = mix(uColor * vShade, uGreen, vRoute);
    gl_FragColor = vec4(mix(base, uAccent, 0.75 * vFlight * (1.0 - vRoute)), uOpacity);
    #include <fog_fragment>
  }
`;

export function streamMaterial(color: string, size: number, opacity: number): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { ...baseUniforms(color, size, opacity), uSettle: { value: 0 } },
    vertexShader: streamVertex,
    fragmentShader: streamFragment,
    fog: true,
    transparent: true,
    depthWrite: false,
  });
}
