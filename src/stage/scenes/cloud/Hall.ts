import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Points,
  ShaderMaterial,
} from "three";
import { mulberry32 } from "../../lib/random";
import { COLS, type Host, ROWS } from "./cortex";
import {
  column,
  filterPlane,
  flight,
  HALL_X,
  hostPosition,
  pulse,
  RACK,
  rejection,
  request,
  type Round,
} from "./loop";

/*
 * The data hall as one point cloud: rack frames, server fronts, blinking LEDs
 * and a score column above every rack. Per-host state (filtered out, score)
 * goes to the shader as uniform arrays, so the whole hall is one draw call.
 * Hall-local metres, floor at y = 0.
 */

const HOSTS = ROWS * COLS;
const SERVERS = 10;
const COLUMN = { points: 160, height: 3.6 } as const;

/** Point kinds. */
const FRAME = 0;
const SERVER = 1;
const LED = 2;
const COL = 3;
const FLOOR = 4;

interface Cloud {
  position: number[];
  host: number[];
  kind: number[];
  seed: number[];
  h: number[];
}

function push(c: Cloud, x: number, y: number, z: number, host: number, kind: number, seed: number, h = 0) {
  c.position.push(x, y, z);
  c.host.push(host);
  c.kind.push(kind);
  c.seed.push(seed);
  c.h.push(h);
}

/** Points of one rack (centred at x, z) facing the aisle on side `face` (±1 along z). */
function rack(c: Cloud, host: number, x: number, z: number, face: number, rand: () => number) {
  const { width: w, height: h, depth: d } = RACK;
  const step = 0.05;
  // the 12 edges of the cabinet
  const xs = [x - w / 2, x + w / 2];
  const ys = [0, h];
  const zs = [z - d / 2, z + d / 2];
  for (const yy of ys)
    for (const zz of zs) for (let t = 0; t <= w; t += step) push(c, xs[0]! + t, yy, zz, host, FRAME, rand());
  for (const xx of xs)
    for (const zz of zs) for (let t = 0; t <= h; t += step) push(c, xx, t, zz, host, FRAME, rand());
  for (const xx of xs)
    for (const yy of ys) for (let t = 0; t <= d; t += step) push(c, xx, yy, zs[0]! + t, host, FRAME, rand());
  // server fronts towards the aisle, each with two LEDs
  const front = z + (face * d) / 2;
  for (let s = 0; s < SERVERS; s++) {
    const y = 0.2 + (s + 0.5) * ((h - 0.35) / SERVERS);
    for (let t = 0.04; t <= w - 0.04; t += 0.035) push(c, x - w / 2 + t, y, front, host, SERVER, rand());
    for (let k = 0; k < 2; k++)
      push(c, x + w / 2 - 0.08 - k * 0.06, y + 0.03, front + face * 0.01, host, LED, rand());
  }
  // the score column above the rack
  for (let i = 0; i < COLUMN.points; i++) {
    const a = rand() * Math.PI * 2;
    const r = 0.03 + rand() * 0.06;
    push(c, x + Math.cos(a) * r, h + 0.15, z + Math.sin(a) * r, host, COL, rand(), i / (COLUMN.points - 1));
  }
}

function buildCloud(): Cloud {
  const c: Cloud = { position: [], host: [], kind: [], seed: [], h: [] };
  const rand = mulberry32(404);
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const [x, z] = hostPosition({ row, col });
      // rows face each other in pairs across the cold aisle
      rack(c, row * COLS + col, x, z, row % 2 === 0 ? 1 : -1, rand);
    }
  }
  // raised floor tiles
  const span = ((ROWS - 1) / 2) * RACK.rowGap + 2;
  for (let x = -HALL_X - 1.2; x <= HALL_X + 1.2; x += 0.6) {
    for (let z = -span; z <= span; z += 0.6) push(c, x, 0, z, 0, FLOOR, rand());
  }
  return c;
}

const vertexShader = /* glsl */ `
  attribute float aHost;
  attribute float aKind;
  attribute float aSeed;
  attribute float aH;
  uniform float uReject[${HOSTS}];
  uniform float uCol[${HOSTS}];
  uniform float uWinner;
  uniform vec2 uWinnerAt;
  uniform float uPulse;
  uniform float uLanded;
  uniform float uTime;
  uniform float uSize;
  uniform float uPixelRatio;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    int i = int(aHost + 0.5);
    float rej = aKind < 3.5 ? uReject[i] : 0.0;
    vec3 p = position;
    // filtered-out racks sink a little
    p.y -= rej * 0.18 * step(aKind, 2.5);

    vec3 frame = vec3(0.32, 0.55, 0.85);
    vec3 server = vec3(0.24, 0.3, 0.62);
    vec3 cyan = vec3(0.27, 0.88, 1.0);
    vec3 dead = vec3(0.2, 0.22, 0.34);
    vec3 color = frame;
    float alpha = 0.75;
    float size = 1.0;

    bool winner = abs(aHost - uWinner) < 0.5;
    if (aKind < 0.5) {
      color = mix(frame, dead, rej);
      alpha = 0.75 - 0.3 * rej;
    } else if (aKind < 1.5) {
      color = mix(server, dead, rej);
      alpha = 0.6 - 0.3 * rej;
    } else if (aKind < 2.5) {
      // LEDs blink at their own pace; filtered-out hosts only glow a faint red
      float rate = 0.6 + aSeed * 2.6;
      float on = step(0.35, fract(uTime * rate + aSeed * 7.0));
      vec3 led = aSeed < 0.6 ? vec3(0.35, 1.0, 0.6) : aSeed < 0.85 ? cyan : vec3(1.0, 0.72, 0.3);
      color = mix(led * (0.35 + 0.65 * on), vec3(0.75, 0.2, 0.22) * 0.45, rej);
      alpha = 1.0 - 0.4 * rej;
      size = 2.0 - 0.6 * rej;
    } else if (aKind < 3.5) {
      // score column: grows from the rack top
      float c = uCol[i];
      p.y += aH * ${COLUMN.height.toFixed(1)} * c;
      color = mix(cyan, vec3(1.0), aH * 0.6);
      alpha = c > 0.001 ? 0.9 : 0.0;
      size = 1.4;
      if (winner) {
        color = vec3(1.0);
        size = 2.0;
      }
    } else {
      color = vec3(0.2, 0.32, 0.55);
      alpha = 0.45;
    }

    // the winner lights up once the VM is in
    if (winner && aKind < 2.5) color = mix(color, vec3(0.75, 1.0, 1.0), uLanded);

    // a pulse runs out from the winner through the hall
    float d = distance(p.xz, uWinnerAt);
    float wave = uPulse > 0.0 ? exp(-pow(d - uPulse * 7.0, 2.0) * 1.5) * exp(-uPulse * 0.7) : 0.0;
    color += cyan * wave * 0.9;

    vColor = color;
    vAlpha = alpha;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * size * uPixelRatio;
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float r = dot(c, c);
    if (r > 0.25) discard;
    gl_FragColor = vec4(vColor, vAlpha * uOpacity * smoothstep(0.25, 0.1, r));
  }
`;

/** The VM request: a cube of points that forms above the hall and streams into the winner. */
const vmVertex = /* glsl */ `
  attribute vec3 aFrom;
  attribute float aSeed;
  uniform float uForm;
  uniform float uFly;
  uniform vec3 uTarget;
  uniform float uSize;
  uniform float uPixelRatio;
  varying float vAlpha;
  void main() {
    vec3 cube = position;
    vec3 p = mix(aFrom, cube, uForm);
    // each point leaves a little after the one before: a stream, not a jump
    float f = clamp((uFly - aSeed * 0.45) / 0.55, 0.0, 1.0);
    f = f * f * (3.0 - 2.0 * f);
    vec3 arc = mix(p, uTarget, f);
    arc.y += sin(3.14159 * f) * 0.8;
    vAlpha = uForm * (1.0 - smoothstep(0.85, 1.0, f));
    vec4 mv = modelViewMatrix * vec4(arc, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * uPixelRatio;
  }
`;

const vmFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vAlpha;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    if (dot(c, c) > 0.25) discard;
    gl_FragColor = vec4(uColor, vAlpha * uOpacity);
  }
`;

/** Above the hall, where the VM request takes shape. */
export const VM_AT = [0, 4.2, 0] as const;
const FILTER_COLORS = ["#ffb648", "#ff6fae", "#a58bff"] as const;

export class DataHall {
  readonly points: Points;
  readonly vm: Points;
  readonly plane: Mesh;
  private readonly material: ShaderMaterial;
  private readonly vmMaterial: ShaderMaterial;
  private readonly reject = new Float32Array(HOSTS);
  private readonly col = new Float32Array(HOSTS);
  /** hall positions of racks, servers and LEDs (for the point morph) */
  readonly surface: Float32Array;

  constructor() {
    const c = buildCloud();
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(c.position, 3));
    g.setAttribute("aHost", new Float32BufferAttribute(c.host, 1));
    g.setAttribute("aKind", new Float32BufferAttribute(c.kind, 1));
    g.setAttribute("aSeed", new Float32BufferAttribute(c.seed, 1));
    g.setAttribute("aH", new Float32BufferAttribute(c.h, 1));
    this.material = new ShaderMaterial({
      uniforms: {
        uReject: { value: this.reject },
        uCol: { value: this.col },
        uWinner: { value: -1 },
        uWinnerAt: { value: [0, 0] },
        uPulse: { value: -1 },
        uLanded: { value: 0 },
        uTime: { value: 0 },
        uSize: { value: 2 },
        uPixelRatio: { value: 1 },
        uOpacity: { value: 1 },
      },
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
    });
    this.points = new Points(g, this.material);
    this.points.frustumCulled = false;
    this.points.userData.selfFade = true;

    const solid: number[] = [];
    for (let i = 0; i < c.kind.length; i++)
      if (c.kind[i]! <= LED) solid.push(...c.position.slice(i * 3, i * 3 + 3));
    this.surface = new Float32Array(solid);

    // the VM request
    const rand = mulberry32(77);
    const n = 700;
    const cube: number[] = [];
    const from: number[] = [];
    const seed: number[] = [];
    const s = 0.45;
    for (let i = 0; i < n; i++) {
      // points on the cube's surface
      const face = Math.floor(rand() * 6);
      const u = (rand() - 0.5) * 2 * s;
      const v = (rand() - 0.5) * 2 * s;
      const axis = face % 3;
      const sign = face < 3 ? s : -s;
      const p = [0, 0, 0];
      p[axis] = sign;
      p[(axis + 1) % 3] = u;
      p[(axis + 2) % 3] = v;
      cube.push(VM_AT[0] + p[0]!, VM_AT[1] + p[1]!, VM_AT[2] + p[2]!);
      const a = rand() * Math.PI * 2;
      const r = 2 + rand() * 3;
      from.push(Math.cos(a) * r, VM_AT[1] + (rand() - 0.3) * 3, Math.sin(a) * r);
      seed.push(rand());
    }
    const vg = new BufferGeometry();
    vg.setAttribute("position", new Float32BufferAttribute(cube, 3));
    vg.setAttribute("aFrom", new Float32BufferAttribute(from, 3));
    vg.setAttribute("aSeed", new Float32BufferAttribute(seed, 1));
    this.vmMaterial = new ShaderMaterial({
      uniforms: {
        uForm: { value: 0 },
        uFly: { value: 0 },
        uTarget: { value: [0, 0, 0] },
        uSize: { value: 2.4 },
        uPixelRatio: { value: 1 },
        uColor: { value: new Color("#ffffff") },
        uOpacity: { value: 1 },
      },
      vertexShader: vmVertex,
      fragmentShader: vmFragment,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    this.vm = new Points(vg, this.vmMaterial);
    this.vm.frustumCulled = false;
    this.vm.userData.selfFade = true;

    // the filter plane, sweeping along x through the rows
    const depth = (ROWS - 1) * RACK.rowGap + 2.4;
    this.plane = new Mesh(
      new PlaneGeometry(depth, 3).rotateY(Math.PI / 2).translate(0, 1.5, 0),
      new MeshBasicMaterial({
        color: FILTER_COLORS[0],
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: AdditiveBlending,
        side: DoubleSide,
        toneMapped: false,
      }),
    );
    this.plane.userData.selfFade = true;
    this.plane.userData.noSample = true;
  }

  /** Bring the hall to second `s` of `round`. `pointScale` shrinks the points as the hall shrinks. */
  update(round: Round, s: number, time: number, opacity: number, pointScale: number, pixelRatio: number) {
    round.hosts.forEach((host: Host, i) => {
      this.reject[i] = rejection(round, host, s);
      this.col[i] = column(round, host, s);
    });
    const winner = round.hosts.findIndex((h) => h.id === round.decision.chosen);
    const target = winner >= 0 ? round.hosts[winner] : undefined;
    const [wx, wz] = target ? hostPosition(target) : [0, 0];
    const f = flight(s);
    const u = this.material.uniforms;
    u.uWinner!.value = winner;
    u.uWinnerAt!.value = [wx, wz];
    u.uPulse!.value = f >= 1 ? pulse(s) : -1;
    u.uLanded!.value = f >= 1 ? Math.min(1, pulse(s) * 2) : 0;
    u.uTime!.value = time;
    u.uOpacity!.value = opacity;
    u.uSize!.value = 2 * pointScale;
    u.uPixelRatio!.value = pixelRatio;
    this.points.visible = opacity > 0.01 && pointScale > 0.05;

    const v = this.vmMaterial.uniforms;
    v.uForm!.value = request(s);
    v.uFly!.value = f;
    v.uTarget!.value = [wx, RACK.height * 0.55, wz];
    v.uOpacity!.value = opacity;
    v.uSize!.value = 2.4 * pointScale;
    v.uPixelRatio!.value = pixelRatio;
    this.vm.visible = this.points.visible && request(s) > 0.01;

    const plane = filterPlane(s);
    const pm = this.plane.material as MeshBasicMaterial;
    if (plane) {
      const local = plane.x;
      this.plane.position.x = local;
      pm.color.set(FILTER_COLORS[plane.index] ?? FILTER_COLORS[0]);
      // fade in at the hall's edge, out at the other
      const edge = Math.min(1, (HALL_X + 0.6 - Math.abs(local)) / 0.8);
      pm.opacity = 0.22 * opacity * Math.max(0, edge);
    } else pm.opacity = 0;
    this.plane.visible = this.points.visible && pm.opacity > 0.005;
    return { plane, winner: target, landed: f >= 1 };
  }

  dispose() {
    this.points.geometry.dispose();
    this.material.dispose();
    this.vm.geometry.dispose();
    this.vmMaterial.dispose();
    this.plane.geometry.dispose();
    (this.plane.material as MeshBasicMaterial).dispose();
  }
}
