import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  BoxGeometry,
  Color,
  EdgesGeometry,
  type Group,
  type Mesh,
  type MeshStandardMaterial,
  Vector3,
} from "three";
import { smoothstep } from "../../../story/progress";
import { storyNow } from "../../../story/store";
import { Label } from "../../annotations/Label";
import { palette } from "../../palette";
import { SOLID } from "../../scan/scanMaterial";
import { Twin } from "../../scan/Twin";
import { COLS, createHosts, ROWS } from "./cortex";
import { hallPlacement, hallPresence } from "./earth";
import { type Phase, PHASE_MS, useCortex } from "./store";

/** Hall layout (metres, hall-local). */
export const HALL = { width: 48, depth: 30, wall: 5 } as const;
const RACK = { w: 0.8, h: 2.2, d: 1.2 } as const;
export const rackPosition = (row: number, col: number) =>
  new Vector3((col - (COLS - 1) / 2) * 1.5, RACK.h / 2, (row - (ROWS - 1) / 2) * 3.8);

const HOSTS = createHosts();
const COLORS = {
  idle: new Color(palette.surfaceDark),
  passed: new Color(palette.surface),
  rejected: new Color("#1a3140"),
  chosen: new Color(palette.accent),
};
const solid = () => SOLID;
const presence = () => ({ value: 0.85 + 0.15 * hallPresence(storyNow().progress), exiting: false });

interface Frame {
  phase: Phase;
  elapsed: number;
  rejected: boolean;
  passed: boolean;
  chosen: boolean;
  score: number;
}

/** Colour and bar height of one rack for the current moment of the placement. */
function rackLook(f: Frame, out: Color): number {
  out.copy(COLORS.idle);
  if (f.phase === "idle") return 0;
  const inFilter = f.phase === "filter";
  const t = inFilter ? smoothstep(0, PHASE_MS.filter * 0.7, f.elapsed) : 1;
  if (f.rejected) {
    out.lerp(COLORS.rejected, t);
    return 0;
  }
  out.lerp(COLORS.passed, t);
  if (f.phase === "filter") return 0;
  const grow = f.phase === "weigh" ? smoothstep(0, PHASE_MS.weigh * 0.8, f.elapsed) : 1;
  if (f.chosen && (f.phase === "place" || f.phase === "done")) out.copy(COLORS.chosen);
  return f.score * grow;
}

function applyRack(mesh: Mesh, bar: Mesh | null, color: Color, height: number) {
  (mesh.material as MeshStandardMaterial).color.copy(color);
  if (!bar) return;
  bar.visible = height > 0.01;
  bar.scale.y = Math.max(0.001, height * 3);
  bar.position.y = RACK.h + 0.2 + (height * 3) / 2;
}

function moveVm(vm: Group, from: Vector3, to: Vector3, t: number, visible: boolean) {
  vm.visible = visible;
  vm.position.lerpVectors(from, to, t);
  vm.rotation.y = t * Math.PI * 2;
}

/**
 * The data hall at Walldorf, standing on the globe. Racks light up as Cortex
 * filters, weighs and places a VM (driven by the console's store).
 */
export function DataCenter() {
  const placement = useMemo(() => hallPlacement(), []);
  const racks = useRef<(Mesh | null)[]>([]);
  const bars = useRef<(Mesh | null)[]>([]);
  const vm = useRef<Group>(null);
  const walls = useMemo(
    () =>
      new EdgesGeometry(new BoxGeometry(HALL.width, HALL.wall, HALL.depth).translate(0, HALL.wall / 2, 0)),
    [],
  );
  const color = useMemo(() => new Color(), []);
  const vmFrom = useMemo(() => new Vector3(0, 14, 18), []);
  const vmTo = useMemo(() => new Vector3(), []);

  useFrame(() => {
    const { phase, phaseStart, decision } = useCortex.getState();
    const elapsed = performance.now() - phaseStart;
    HOSTS.forEach((host, i) => {
      const mesh = racks.current[i];
      if (!mesh) return;
      const height = rackLook(
        {
          phase,
          elapsed,
          rejected: decision?.rejected.has(host.id) ?? false,
          passed: decision?.scores.has(host.id) ?? false,
          chosen: decision?.chosen === host.id,
          score: decision?.scores.get(host.id) ?? 0,
        },
        color,
      );
      applyRack(mesh, bars.current[i] ?? null, color, height);
    });

    const chosen = HOSTS.find((h) => h.id === decision?.chosen);
    if (vm.current && chosen) {
      const target = rackPosition(chosen.row, chosen.col);
      vmTo.set(target.x, RACK.h + 0.4, target.z);
      const t = phase === "place" ? smoothstep(0, PHASE_MS.place, elapsed) : phase === "done" ? 1 : 0;
      moveVm(vm.current, vmFrom, vmTo, t, phase === "place");
    } else if (vm.current) {
      vm.current.visible = false;
    }
  });

  return (
    <group position={placement.position} quaternion={placement.quaternion}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
        <planeGeometry args={[HALL.width, HALL.depth]} />
        <meshStandardMaterial color={palette.ground} roughness={1} />
      </mesh>
      <lineSegments geometry={walls}>
        <lineBasicMaterial color={palette.wire} transparent opacity={0.6} />
      </lineSegments>

      <Twin state={solid} showPlane={false}>
        {HOSTS.map((host, i) => (
          <mesh
            key={host.id}
            position={rackPosition(host.row, host.col)}
            ref={(el) => {
              racks.current[i] = el;
            }}
          >
            <boxGeometry args={[RACK.w, RACK.h, RACK.d]} />
            <meshStandardMaterial color={palette.surfaceDark} roughness={0.6} metalness={0.2} />
          </mesh>
        ))}
      </Twin>

      {HOSTS.map((host, i) => {
        const p = rackPosition(host.row, host.col);
        return (
          <mesh
            key={host.id}
            position={[p.x, RACK.h, p.z]}
            visible={false}
            ref={(el) => {
              bars.current[i] = el;
            }}
          >
            <boxGeometry args={[0.3, 1, 0.3]} />
            <meshBasicMaterial color={palette.accent} transparent opacity={0.8} toneMapped={false} />
          </mesh>
        );
      })}

      <group ref={vm} visible={false}>
        <mesh>
          <boxGeometry args={[0.7, 0.7, 0.7]} />
          <meshBasicMaterial color={palette.accent} toneMapped={false} />
        </mesh>
      </group>

      {(["a", "b", "c"] as const).map((az, k) => (
        <Label
          key={az}
          position={[-HALL.width / 2 + 1, 0.5, (k * 2 + 0.5 - (ROWS - 1) / 2) * 3.8]}
          reveal={presence}
          align="right"
        >
          {`AZ ${az} · ROWS ${"ABCDEF"[k * 2]}–${"ABCDEF"[k * 2 + 1]}`}
        </Label>
      ))}
      <Label position={[HALL.width / 2, HALL.wall, -HALL.depth / 2]} reveal={presence}>
        WALLDORF · DATA HALL · 60 HOSTS
      </Label>
    </group>
  );
}
