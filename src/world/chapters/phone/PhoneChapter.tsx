import { RoundedBox } from "@react-three/drei";
import { type ThreeEvent, useFrame } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef } from "react";
import type { Group } from "three";
import { projects } from "../../../content/cv";
import { storyNow } from "../../../story/store";
import { Dimension } from "../../annotations/Dimension";
import { Label } from "../../annotations/Label";
import { palette } from "../../palette";
import { Twin } from "../../scan/Twin";
import { bikeFrame, phoneBody } from "../bike/refs";
import { focusState, phase, phonePose, SCAN_DIRECTION } from "../bike/rig";
import { useChapterReveal } from "../useChapterReveal";
import { PhoneScreen } from "./screen";

/** Phone body in scene units (≈ 71 × 146 × 8 mm). */
export const PHONE = { width: 0.5, height: 1.03, depth: 0.055 } as const;
const SCREEN_W = 0.46;
const SCREEN_H = 0.935;

const KEYS: Record<string, "up" | "down" | "left" | "right"> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
};

const setCursor = (e: ThreeEvent<PointerEvent>, pointer: boolean) => {
  const canvas = e.nativeEvent.target;
  if (canvas instanceof HTMLElement) canvas.style.cursor = pointer ? "pointer" : "";
};

const phoneState = () => focusState(storyNow().progress);
const LABELS_LEAVE = [0.74, 0.8] as const;

/** Chapter 1: Android. Code types itself on the display, then my apps appear. */
export function PhoneChapter() {
  // labels belong to chapter 1 and leave before the phone starts to spin;
  // the phone itself lives on into chapter 2
  const chapter = useChapterReveal(0);
  const reveal = useCallback(() => {
    const r = chapter();
    return { ...r, value: Math.min(r.value, 1 - phase(LABELS_LEAVE, storyNow().progress)) };
  }, [chapter]);
  const pose = useRef<Group>(null);

  const screen = useMemo(() => {
    const apps = projects
      .filter((p) => p.chapter === "android" && p.repository)
      .map((p) => ({ title: p.title, thumbnail: p.thumbnail, href: p.repository ?? "" }));
    return new PhoneScreen(apps);
  }, []);
  useEffect(() => () => screen.dispose(), [screen]);

  // arrow keys drive the puzzle while it is open and the chapter is on screen
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const dir = KEYS[e.key];
      if (!dir || storyNow().progress > 0.9) return;
      if (screen.key(dir)) e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [screen]);

  useFrame(({ clock }) => {
    const p = storyNow().progress;
    screen.update(clock.elapsedTime, p);
    const g = pose.current;
    if (g) phonePose(p, g.position, g.quaternion);
  });

  const active = () => reveal().value > 0.95 && screen.interactive(storyNow().progress);

  const onMove = (e: ThreeEvent<PointerEvent>) => {
    if (!e.uv || !active()) return setCursor(e, false);
    e.stopPropagation();
    setCursor(e, screen.pointer(e.uv.x, e.uv.y));
  };
  const onLeave = (e: ThreeEvent<PointerEvent>) => {
    screen.leave();
    setCursor(e, false);
  };
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (!e.uv || !active()) return;
    e.stopPropagation();
    const result = screen.click(e.uv.x, e.uv.y);
    if (result) window.open(result.open, "_blank", "noopener,noreferrer");
  };

  const { width, height, depth } = PHONE;
  return (
    <group>
      <group ref={pose}>
        <Twin state={phoneState} direction={SCAN_DIRECTION} extentFrom={bikeFrame}>
          <RoundedBox ref={phoneBody} args={[width, height, depth]} radius={0.045} smoothness={4}>
            <meshStandardMaterial color={palette.surface} roughness={0.55} metalness={0.1} />
          </RoundedBox>
          {/* display */}
          <mesh
            position={[0, 0, depth / 2 + 0.0008]}
            onPointerMove={onMove}
            onPointerLeave={onLeave}
            onClick={onClick}
          >
            <planeGeometry args={[SCREEN_W, SCREEN_H]} />
            <meshBasicMaterial map={screen.texture} toneMapped={false} />
          </mesh>
          {/* side buttons */}
          <mesh position={[width / 2 + 0.004, 0.22, 0]}>
            <boxGeometry args={[0.008, 0.13, 0.02]} />
            <meshStandardMaterial color={palette.surfaceDark} />
          </mesh>
          <mesh position={[width / 2 + 0.004, 0.02, 0]}>
            <boxGeometry args={[0.008, 0.07, 0.02]} />
            <meshStandardMaterial color={palette.surfaceDark} />
          </mesh>
          {/* camera bump */}
          <RoundedBox args={[0.16, 0.2, 0.012]} radius={0.02} position={[-0.12, 0.36, -depth / 2 - 0.006]}>
            <meshStandardMaterial color={palette.surfaceDark} roughness={0.4} />
          </RoundedBox>
        </Twin>
      </group>

      <Dimension
        from={[-width / 2, -height / 2 - 0.07, 0]}
        to={[width / 2, -height / 2 - 0.07, 0]}
        tick={[0, 1, 0]}
        label="71 mm"
        reveal={reveal}
      />
      <Dimension
        from={[width / 2 + 0.08, -height / 2, 0]}
        to={[width / 2 + 0.08, height / 2, 0]}
        tick={[1, 0, 0]}
        label="146 mm"
        reveal={reveal}
      />
      <Label position={[width / 2 + 0.02, height / 2 - 0.05, 0]} reveal={reveal}>
        ANDROID · JAVA · API 21
      </Label>
    </group>
  );
}
