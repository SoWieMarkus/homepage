import { useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  type Group,
  InstancedBufferAttribute,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  Vector3,
} from "three";
import { smoothstep } from "../../../story/progress";
import { storyNow } from "../../../story/store";
import { Label } from "../../annotations/Label";
import { palette } from "../../palette";
import { mulberry32 } from "../wind/geo";
import { COLS, createHosts, type Decision, ROWS } from "./cortex";
import { hallPlacement, hallPresence } from "./earth";
import { colX, facing, HALL, HATCH, HOST_SLOT, RACK, rowZ, SERVER, slotY } from "./hall";
import { type Phase, PHASE_MS, useCortex } from "./store";

const HOSTS = createHosts();
const RACKS = ROWS * COLS;
const SERVERS = RACKS * RACK.slots;
/** three status lights on the front, one power light on the back */
const LEDS_PER_SERVER = 4;

/** Server kinds and their front colours: the colourful rectangles in the racks. */
const KINDS = [
  { name: "compute", color: "#3f7396", share: 0.5 },
  { name: "storage", color: "#2f7d6d", share: 0.2 },
  { name: "network", color: "#6a5c9c", share: 0.1 },
  { name: "gpu", color: "#a0703a", share: 0.08 },
  { name: "empty", color: "#16222a", share: 0.12 },
] as const;
const HOST_COLOR = new Color("#4f8db3");
const REJECTED_COLOR = new Color("#1d2c35");
const CHOSEN_COLOR = new Color(palette.accent);
const LED_COLORS = ["#5dff9a", "#5dff9a", "#5dff9a", "#59c8ff", "#ffc04d", "#ffffff"].map(
  (c) => new Color(c),
);

const presence = () => ({ value: 0.85 + 0.15 * hallPresence(storyNow().progress), exiting: false });
const serverIndex = (rack: number, slot: number) => rack * RACK.slots + slot;
const hostRack = (row: number, col: number) => row * COLS + col;

// --- what each host server does at a moment of the placement --------------------

interface Motion {
  /** how far the server is pulled out of its rack (m) */
  slide: number;
  /** LED brightness (1 normal, 0 dark, >1 flashing) */
  boost: number;
  color: Color;
}

/** Slide, LEDs and colour of one host's server for the current phase. */
export function hostMotion(
  phase: Phase,
  elapsed: number,
  id: string,
  decision: Decision | null,
  out: Motion,
): Motion {
  out.slide = 0;
  out.boost = 1;
  out.color.copy(HOST_COLOR);
  if (!decision || phase === "idle") return out;
  const rejected = decision.rejected.has(id);
  const score = decision.scores.get(id) ?? 0;
  const chosen = decision.chosen === id;
  if (phase === "filter") {
    // every host is checked: out a little, rejected ones go back in and go dark
    const t = Math.min(1, elapsed / PHASE_MS.filter);
    out.slide = rejected ? 0.16 * Math.sin(Math.PI * Math.min(1, t * 1.6)) : 0.16 * smoothstep(0, 0.4, t);
    if (rejected) {
      out.boost = 1 - 0.85 * smoothstep(0.4, 0.8, t);
      out.color.lerp(REJECTED_COLOR, smoothstep(0.4, 0.8, t));
    }
    return out;
  }
  if (rejected) {
    out.boost = 0.15;
    out.color.copy(REJECTED_COLOR);
    return out;
  }
  if (phase === "weigh") {
    // the better the score, the further it comes out
    const grow = smoothstep(0, PHASE_MS.weigh * 0.8, elapsed);
    out.slide = 0.16 + 0.5 * score * grow;
    return out;
  }
  if (phase === "place") {
    const t = Math.min(1, elapsed / PHASE_MS.place);
    if (!chosen) {
      out.slide = (0.16 + 0.5 * score) * (1 - smoothstep(0, 0.4, t));
      return out;
    }
    // the winner comes all the way out, takes the VM, slides home
    out.slide = 0.85 * smoothstep(0, 0.3, t) * (1 - smoothstep(0.8, 1, t));
    out.color.lerp(CHOSEN_COLOR, smoothstep(0.2, 0.6, t));
    return out;
  }
  // done: the chosen server flashes its LEDs
  if (chosen) {
    out.color.copy(CHOSEN_COLOR);
    out.boost = 1.3 + 1.5 * Math.max(0, Math.sin(elapsed / 90)) * (1 - smoothstep(800, 2000, elapsed));
  }
  return out;
}

// --- building the hall ----------------------------------------------------------------

function ledMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute float aBoost;
      uniform float uTime;
      varying vec3 vColor;
      varying float vLight;
      float hash(float n) { return fract(sin(n) * 43758.5453); }
      void main() {
        vColor = instanceColor;
        float id = float(gl_InstanceID);
        // every LED its own rhythm; some stay on, some flicker, some blink slowly
        float rate = 0.3 + hash(id * 1.7) * 6.0;
        float duty = 0.2 + hash(id * 3.1) * 0.75;
        float on = step(fract(uTime * rate + hash(id * 9.3)), duty);
        vLight = mix(0.18, 1.0, on) * aBoost;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vLight;
      void main() {
        gl_FragColor = vec4(vColor * vLight * 1.5, 1.0);
      }
    `,
    toneMapped: false,
  });
}

interface Hall {
  racks: InstancedMesh;
  servers: InstancedMesh;
  leds: InstancedMesh;
  boost: InstancedBufferAttribute;
  floor: LineSegments;
  /** base matrices, to add each host's slide to */
  serverBase: Matrix4[];
  ledLocal: Matrix4[];
  vm: Mesh;
}

const tmpM = new Matrix4();
const slideM = new Matrix4();
const ledM = new Matrix4();
const tmpQ = new Quaternion();
const tmpP = new Vector3();
const tmpS = new Vector3();

function createHall(): Hall {
  const rand = mulberry32(4711);
  const racks = new InstancedMesh(
    new BoxGeometry(RACK.w * 0.98, RACK.h, RACK.d),
    new MeshStandardMaterial({ color: "#16232b", roughness: 0.6, metalness: 0.35 }),
    RACKS,
  );
  const servers = new InstancedMesh(
    new BoxGeometry(RACK.w * 0.9, SERVER.h * 0.84, SERVER.depth),
    new MeshStandardMaterial({ color: "#ffffff", roughness: 0.5, metalness: 0.2 }),
    SERVERS,
  );
  const leds = new InstancedMesh(new PlaneGeometry(1, 1), ledMaterial(), SERVERS * LEDS_PER_SERVER);
  const boost = new InstancedBufferAttribute(new Float32Array(SERVERS * LEDS_PER_SERVER).fill(1), 1);
  leds.geometry.setAttribute("aBoost", boost);

  const serverBase: Matrix4[] = [];
  const ledLocal: Matrix4[] = [];
  const color = new Color();
  const ledRot = new Quaternion();
  const backRot = new Quaternion();
  for (let row = 0; row < ROWS; row++) {
    const f = facing(row);
    // lamps face out of the rack front
    ledRot.setFromAxisAngle(new Vector3(0, 1, 0), f > 0 ? 0 : Math.PI);
    backRot.setFromAxisAngle(new Vector3(0, 1, 0), f > 0 ? Math.PI : 0);
    for (let col = 0; col < COLS; col++) {
      const rack = hostRack(row, col);
      racks.setMatrixAt(rack, tmpM.makeTranslation(colX(col), RACK.h / 2, rowZ(row)));
      for (let slot = 0; slot < RACK.slots; slot++) {
        const s = serverIndex(rack, slot);
        const z = rowZ(row) + f * (RACK.d / 2 - SERVER.depth / 2 + 0.03);
        const base = new Matrix4().makeTranslation(colX(col), slotY(slot), z);
        serverBase.push(base);
        servers.setMatrixAt(s, base);
        const host = slot === HOST_SLOT;
        let r = rand();
        const kind = host ? null : (KINDS.find((k) => (r -= k.share) < 0) ?? KINDS[0]);
        servers.setColorAt(s, host ? HOST_COLOR : color.set(kind!.color));
        const empty = kind?.name === "empty";
        for (let l = 0; l < LEDS_PER_SERVER; l++) {
          const i = s * LEDS_PER_SERVER + l;
          // front: dots and short bars spread over the panel; back: one power light
          const back = l === LEDS_PER_SERVER - 1;
          const bar = !back && rand() < 0.3;
          const at = back
            ? tmpP.set(RACK.w * 0.3, 0, -f * (SERVER.depth / 2 + 0.002))
            : tmpP.set(
                -RACK.w * 0.36 + l * 0.05 + rand() * 0.02,
                (rand() - 0.5) * SERVER.h * 0.4,
                f * (SERVER.depth / 2 + 0.002),
              );
          const local = new Matrix4().compose(
            at,
            back ? backRot : ledRot,
            tmpS.set(bar ? 0.05 : 0.014, bar ? 0.008 : 0.014, 1),
          );
          ledLocal.push(local);
          leds.setMatrixAt(i, tmpM.multiplyMatrices(base, local));
          const lamp = back ? LED_COLORS[0]! : LED_COLORS[Math.floor(rand() * LED_COLORS.length)]!;
          leds.setColorAt(i, empty ? color.set("#000000") : lamp);
        }
      }
    }
  }
  for (const m of [racks, servers, leds]) {
    m.raycast = () => {};
    m.frustumCulled = false;
  }

  // raised floor tiles (0.6 m) as a faint grid
  const grid: number[] = [];
  const w = HALL.width / 2;
  const d = HALL.depth / 2;
  for (let x = -w; x <= w + 1e-6; x += 0.6) grid.push(x, 0.01, -d, x, 0.01, d);
  for (let z = -d; z <= d + 1e-6; z += 0.6) grid.push(-w, 0.01, z, w, 0.01, z);
  const floorGeometry = new BufferGeometry();
  floorGeometry.setAttribute("position", new Float32BufferAttribute(grid, 3));
  const floor = new LineSegments(
    floorGeometry,
    new LineBasicMaterial({ color: palette.grid, transparent: true, opacity: 0.35 }),
  );

  const vm = new Mesh(
    new BoxGeometry(0.36, 0.36, 0.36),
    new MeshBasicMaterial({ color: palette.accent, toneMapped: false }),
  );
  vm.visible = false;

  return { racks, servers, leds, boost, floor, serverBase, ledLocal, vm };
}

function disposeHall(h: Hall) {
  for (const m of [h.racks, h.servers, h.leds, h.vm]) {
    m.geometry.dispose();
    (m.material as MeshStandardMaterial).dispose();
  }
  h.floor.geometry.dispose();
  (h.floor.material as LineBasicMaterial).dispose();
}

const motion: Motion = { slide: 0, boost: 1, color: new Color() };
const vmFrom = new Vector3(HATCH.x + 2, 2.8, HATCH.z);
const vmTo = new Vector3();

/** Move the host servers (and their LEDs) and the VM for this moment of the placement. */
function animateHall(h: Hall, time: number) {
  const { phase, phaseStart, decision } = useCortex.getState();
  const elapsed = performance.now() - phaseStart;
  let chosenSlide = 0;
  HOSTS.forEach((host) => {
    const rack = hostRack(host.row, host.col);
    const s = serverIndex(rack, HOST_SLOT);
    hostMotion(phase, elapsed, host.id, decision, motion);
    const f = facing(host.row);
    tmpM.copy(h.serverBase[s]!).premultiply(slideM.makeTranslation(0, 0, f * motion.slide));
    h.servers.setMatrixAt(s, tmpM);
    h.servers.setColorAt(s, motion.color);
    for (let l = 0; l < LEDS_PER_SERVER; l++) {
      const i = s * LEDS_PER_SERVER + l;
      h.leds.setMatrixAt(i, ledM.multiplyMatrices(tmpM, h.ledLocal[i]!));
      h.boost.setX(i, motion.boost);
    }
    if (decision?.chosen === host.id) {
      chosenSlide = motion.slide;
      tmpM.decompose(vmTo, tmpQ, tmpS);
      vmTo.z += f * (SERVER.depth / 2 + 0.25);
    }
  });
  h.servers.instanceMatrix.needsUpdate = true;
  if (h.servers.instanceColor) h.servers.instanceColor.needsUpdate = true;
  h.leds.instanceMatrix.needsUpdate = true;
  h.boost.needsUpdate = true;
  (h.leds.material as ShaderMaterial).uniforms.uTime!.value = time;

  // the VM flies from above the aisle into the pulled-out server
  const t = phase === "place" ? Math.min(1, elapsed / PHASE_MS.place) : 0;
  const flight = smoothstep(0.25, 0.75, t);
  h.vm.visible = phase === "place" && t < 0.8 && chosenSlide > 0.1;
  h.vm.position.lerpVectors(vmFrom, vmTo, flight);
  h.vm.position.y += Math.sin(Math.PI * flight) * 0.8;
  h.vm.rotation.y = flight * Math.PI * 2;
}

/**
 * The data hall at Walldorf: rows of racks shoulder to shoulder, every rack
 * full of servers (coloured by kind) with blinking LEDs. When Cortex places
 * a VM, the host servers slide out to be checked and weighed, the winner
 * takes the VM, and its lights flash.
 */
export function DataCenter() {
  const [hall] = useState(createHall);
  useEffect(() => () => disposeHall(hall), [hall]);
  const [placement] = useState(hallPlacement);
  const ref = useRef<Group>(null);

  useFrame(({ clock }) => {
    const group = ref.current;
    if (!group) return;
    const p = storyNow().progress;
    // the hall is only there from the cable's end until we leave for orbit
    group.visible = p > 3.15 && p < 3.75;
    if (!group.visible) return;
    animateHall(hall, storyNow().reducedMotion ? 0 : clock.elapsedTime);
  });

  return (
    <group ref={ref} position={placement.position} quaternion={placement.quaternion}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[HALL.width, HALL.depth]} />
        <meshStandardMaterial color="#0c1a22" roughness={0.9} />
      </mesh>
      <primitive object={hall.floor} />
      <primitive object={hall.racks} />
      <primitive object={hall.servers} />
      <primitive object={hall.leds} />
      <primitive object={hall.vm} />
      {/* the floor hatch the fibre comes up through */}
      <mesh position={[HATCH.x, 0.02, HATCH.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.9, 1.05, 32]} />
        <meshBasicMaterial color={palette.accent} toneMapped={false} />
      </mesh>

      {(["a", "b", "c"] as const).map((az, k) => (
        <Label
          key={az}
          position={[colX(0) - 0.6, RACK.h + 0.3, (rowZ(k * 2) + rowZ(k * 2 + 1)) / 2]}
          reveal={presence}
          align="right"
        >
          {`AZ ${az} · ROWS ${"ABCDEF"[k * 2]}–${"ABCDEF"[k * 2 + 1]}`}
        </Label>
      ))}
      <Label position={[colX(COLS - 1) + 1, RACK.h + 0.8, rowZ(0)]} reveal={presence}>
        WALLDORF · DATA HALL · 60 HOSTS
      </Label>
    </group>
  );
}
