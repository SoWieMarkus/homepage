import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DynamicDrawUsage,
  Points,
  ShaderMaterial,
} from "three";
import { AMBIENT } from "../ambient";
import { directorNow } from "../director";
import { type Flow, pointsPresence, rest, resting } from "../flow";
import { morphT } from "../scenes/phone/flight";
import { mulberry32 } from "../lib/random";
import { handles, rig } from "../registry";
import { SCENES } from "../scenes";
import { collectTriangles } from "./collect";
import { byHeight, sampleTriangles } from "./sample";

const vertexShader = /* glsl */ `
  attribute vec3 aFrom;
  attribute vec3 aTo;
  attribute float aSeed;
  uniform float uT;
  uniform float uSize;
  uniform float uPixelRatio;
  uniform float uTime;
  varying float vMix;
  varying float vArc;

  vec3 hash3(float s) {
    return fract(sin(vec3(s * 127.1, s * 311.7, s * 74.7)) * 43758.5453) * 2.0 - 1.0;
  }

  void main() {
    // points leave one after another (the clouds are ordered bottom to top)
    float delay = aSeed * 0.3;
    float local = clamp((uT - 0.06 - delay) / 0.62, 0.0, 1.0);
    float e = local < 0.5 ? 4.0 * local * local * local : 1.0 - pow(-2.0 * local + 2.0, 3.0) / 2.0;
    vec3 p = mix(aFrom, aTo, e);

    // lift off on an arc and swirl around the vertical through the midpoint
    float arc = sin(3.14159265 * e);
    float dist = distance(aFrom, aTo);
    vec3 dir = normalize(hash3(aSeed + 0.13) + vec3(0.0, 0.7, 0.0));
    p += dir * arc * (0.12 + 0.2 * dist);
    vec3 c = (aFrom + aTo) * 0.5;
    float ang = arc * (aSeed - 0.5) * 2.4;
    vec2 xz = p.xz - c.xz;
    float cs = cos(ang);
    float sn = sin(ang);
    p.xz = c.xz + vec2(xz.x * cs - xz.y * sn, xz.x * sn + xz.y * cs);

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float twinkle = 0.8 + 0.2 * sin(uTime * 3.0 + aSeed * 40.0);
    gl_PointSize = uSize * uPixelRatio * (0.7 + arc * 0.6) * twinkle / -mv.z;
    vMix = e;
    vArc = arc;
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uColorFrom;
  uniform vec3 uColorTo;
  uniform float uOpacity;
  varying float vMix;
  varying float vArc;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float alpha = smoothstep(0.5, 0.15, d);
    vec3 color = mix(uColorFrom, uColorTo, vMix) + vec3(0.25) * vArc;
    gl_FragColor = vec4(color, alpha * uOpacity);
  }
`;

/** Point cloud of scene `i`, ordered for pairing. */
function cloudOf(i: number, partner: number, n: number, seed: number): Float32Array {
  const h = handles[i];
  const custom = h?.cloud?.(n, partner);
  if (custom) return byHeight(custom);
  const tris = h?.root ? collectTriangles(h.root) : new Float32Array();
  return byHeight(sampleTriangles(tris, n, mulberry32(seed)));
}

const sceneOf = (i: number) => SCENES[i] ?? "phone";

/** The travelling cloud: geometry, shader, and which pair of scenes it carries. */
class MorphCloud {
  readonly points: Points;
  private readonly geometry = new BufferGeometry();
  private readonly material: ShaderMaterial;
  private readonly from: BufferAttribute;
  private readonly to: BufferAttribute;
  private pair = "";
  private pending = 0;
  private legs = 0;

  constructor(private readonly count: number) {
    this.from = new BufferAttribute(new Float32Array(count * 3), 3).setUsage(DynamicDrawUsage);
    this.to = new BufferAttribute(new Float32Array(count * 3), 3).setUsage(DynamicDrawUsage);
    const seed = new Float32Array(count);
    const rand = mulberry32(42);
    for (let i = 0; i < count; i++) seed[i] = rand();
    this.geometry.setAttribute("position", this.from); // three needs one; the shader moves the points
    this.geometry.setAttribute("aFrom", this.from);
    this.geometry.setAttribute("aTo", this.to);
    this.geometry.setAttribute("aSeed", new BufferAttribute(seed, 1));

    this.material = new ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: {
        uT: { value: 0 },
        uSize: { value: 5 },
        uPixelRatio: { value: 1 },
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uColorFrom: { value: new Color() },
        uColorTo: { value: new Color() },
      },
    });
    this.points = new Points(this.geometry, this.material);
    this.points.frustumCulled = false;
    this.points.visible = false;
  }

  update(flow: Flow, time: number, pixelRatio: number) {
    if (resting(flow)) {
      this.points.visible = false;
      this.pair = "";
      return;
    }

    const key = `${flow.from}>${flow.to}`;
    if (key !== this.pair) {
      if (this.pair === `${flow.to}>${flow.from}`) this.swapEnds();
      // give the arriving scene one frame to pose itself before sampling it
      else this.pending = 1;
      this.pair = key;
    }
    if (this.pending > 0) {
      this.pending--;
      if (this.pending === 0) this.sample(flow);
      this.points.visible = false;
      return;
    }

    const u = this.material.uniforms;
    this.points.visible = true;
    // the phone's handoff runs the cloud on its own, faster clock
    const t = morphT(flow);
    u.uT!.value = t;
    u.uTime!.value = time;
    u.uOpacity!.value = pointsPresence({ ...flow, t });
    u.uPixelRatio!.value = pixelRatio;
    // about 2.5 px at the distance the camera looks at, whatever the scene's scale
    u.uSize!.value = 2.5 * rig.distance;
    (u.uColorFrom!.value as Color).set(AMBIENT[sceneOf(flow.from)].points);
    (u.uColorTo!.value as Color).set(AMBIENT[sceneOf(flow.to)].points);
  }

  dispose() {
    this.geometry.dispose();
    this.material.dispose();
  }

  private sample(flow: Flow) {
    this.legs++;
    (this.from.array as Float32Array).set(cloudOf(flow.from, flow.to, this.count, this.legs * 2));
    (this.to.array as Float32Array).set(cloudOf(flow.to, flow.from, this.count, this.legs * 2 + 1));
    this.from.needsUpdate = this.to.needsUpdate = true;
  }

  /** Reversed mid-flight: same clouds, swapped ends. */
  private swapEnds() {
    const a = this.from.array as Float32Array;
    const b = this.to.array as Float32Array;
    const tmp = Float32Array.from(a);
    a.set(b);
    b.set(tmp);
    this.from.needsUpdate = this.to.needsUpdate = true;
  }
}

/**
 * Carries one scene into the next: the old scene's surfaces break into
 * points, fly, and settle on the new scene's surfaces.
 */
export function PointMorph() {
  const quality = directorNow().quality;
  const count = quality === "high" ? 32000 : 14000;
  const gl = useThree((s) => s.gl);
  const cloud = useMemo(() => new MorphCloud(count), [count]);
  useEffect(() => () => cloud.dispose(), [cloud]);
  useFrame(({ clock }) => {
    const { flow, reducedMotion } = directorNow();
    // reduced motion: no flying points, the scenes just cut
    cloud.update(reducedMotion ? rest(flow.to) : flow, clock.elapsedTime, gl.getPixelRatio());
  });
  return <primitive object={cloud.points} />;
}
