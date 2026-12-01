import { type ThreeEvent, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Euler, type Group, Quaternion, Vector3 } from "three";
import { projects } from "../../../content/cv";
import { directorNow, goTo, sceneTime } from "../../director";
import { resting } from "../../flow";
import { mulberry32 } from "../../lib/random";
import { slabGeometry } from "../../lib/slab";
import { disc } from "../../morph/sample";
import { palette } from "../../palette";
import { type CameraPose, useScene, type View } from "../../registry";
import { sceneIndex } from "../../scenes";
import { mountPose, PHONE_HERO, PHONE_SCALE } from "../bike/bike";
import { flightEase, flightPose, flightProgress, groundForPhone, phonePresence, phoneRig } from "./flight";
import { openCvOverlay } from "../../../cv/CvOverlay";
import { PhoneScreen } from "./screen";
import { heroSlot, narrowPhoneFrame } from "./slot";

/** Phone body in model units (× PHONE_SCALE ≈ 71 × 146 × 8 mm). */
export const PHONE = { width: 0.5, height: 1.03, depth: 0.055 } as const;
const SCREEN_W = 0.46;
const SCREEN_H = 0.935;
const INDEX = sceneIndex("phone");
const FOV = 32;

// big screen corners, edges rounded within the thin body
const body = slabGeometry(PHONE.width, PHONE.height, PHONE.depth, 0.045, 0.022);
const bump = slabGeometry(0.16, 0.2, 0.012, 0.02, 0.005);

const KEYS: Record<string, "up" | "down" | "left" | "right"> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
};

/**
 * Beside the welcome text: about 60 % of the screen height on desktop; on
 * phones in its slot below the text, scrolling up with the page.
 */
function camera({ aspect, narrow }: View): CameraPose {
  const span = 2 * Math.tan(((FOV / 2) * Math.PI) / 180);
  const below = narrowPhoneFrame(heroSlot, window.scrollY, window.innerHeight);
  const heightShare = narrow ? below.heightShare : 0.62;
  const widthShare = narrow ? 0.62 : 0.3;
  const h = PHONE.height * PHONE_SCALE;
  const w = PHONE.width * PHONE_SCALE;
  const d = Math.max(h / (heightShare * span), w / (widthShare * span * aspect));
  const [x, y, z] = PHONE_HERO.toArray();
  return {
    position: [x, y + 0.003, z + d],
    target: [x, y, z],
    fov: FOV,
    frame: narrow ? [0.5, below.y] : [0.72, 0.52],
  };
}

/** The phone is on screen and settled: only then does it take input. */
function here() {
  const { flow } = directorNow();
  return resting(flow) && flow.to === INDEX;
}

/** Without the phone's own points, the bike rises out of the ground instead. */
const cloud = (n: number, partner: number) => (groundForPhone(partner) ? disc(n, 1.5, mulberry32(11)) : null);

const hero = { position: new Vector3(), rotation: new Quaternion() };
const mount = { position: new Vector3(), rotation: new Quaternion() };
const euler = new Euler();

const setCursor = (e: ThreeEvent<PointerEvent>, pointer: boolean) => {
  const canvas = e.nativeEvent.target;
  if (canvas instanceof HTMLElement) canvas.style.cursor = pointer ? "pointer" : "";
};

/** Scene 1: the phone. Code types itself, then my apps and a puzzle you can play. */
export function PhoneScene() {
  const root = useScene(INDEX, { camera, cloud, presence: phonePresence });
  const pose = useRef<Group>(null);
  const wiped = useRef(0);

  const screen = useMemo(() => {
    const apps = projects
      .filter((p) => p.chapter === "android" && p.repository)
      .map((p) => ({
        id: p.id,
        title: p.title,
        thumbnail: p.thumbnail,
        href: p.repository ?? "",
        store: p.url?.startsWith("https://play.google.com") ? p.url : undefined,
      }));
    return new PhoneScreen(apps);
  }, []);
  useEffect(() => () => screen.dispose(), [screen]);

  // arrow keys drive the puzzle while it is open and the phone is on screen
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const dir = KEYS[e.key];
      if (!dir || !here()) return;
      if (screen.key(dir)) e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [screen]);

  useFrame(({ clock }) => {
    const g = pose.current;
    if (!g || !root.current?.visible) return;
    const time = clock.elapsedTime;
    const { flow, reducedMotion } = directorNow();
    const k = flightProgress(flow);
    const e = flightEase(k);

    // the code plays once; after that the home screen stays. On the bar: the ride.
    wiped.current = Math.max(wiped.current, PhoneScreen.wipeAt(sceneTime(INDEX)));
    screen.update(time, { wipe: wiped.current, ride: e > 0.5 });

    // floating beside the welcome text…
    const still = reducedMotion ? 0 : 1 - e;
    hero.position.copy(PHONE_HERO);
    hero.position.y += Math.sin(time * 0.8) * 0.002 * still;
    euler.set(0.05 + Math.sin(time * 0.6) * 0.02 * still, -0.32 + Math.sin(time * 0.4) * 0.05 * still, 0.02);
    hero.rotation.setFromEuler(euler);
    // …turning and gliding down onto the handlebar
    mountPose(mount.position, mount.rotation);
    flightPose(e, hero, mount, g.position, g.quaternion);
    g.updateMatrixWorld();
    g.getWorldPosition(phoneRig.position);
  });

  const active = () => here() && screen.interactive;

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
    if (!result) return;
    if ("scene" in result) {
      // the CV app opens the CV at a glance; the other apps fly to their scene
      if (result.scene === "cv") openCvOverlay();
      else goTo(result.scene);
    } else window.open(result.open, "_blank", "noopener,noreferrer");
  };

  const { width, depth } = PHONE;
  return (
    <group ref={root}>
      <group ref={pose}>
        <group scale={PHONE_SCALE}>
          <mesh geometry={body}>
            <meshStandardMaterial color={palette.surface} roughness={0.55} metalness={0.1} />
          </mesh>
          {/* display */}
          <mesh
            position={[0, 0, depth / 2 + 0.0008]}
            onPointerMove={onMove}
            onPointerLeave={onLeave}
            onClick={onClick}
          >
            <planeGeometry args={[SCREEN_W, SCREEN_H, 8, 16]} />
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
          <mesh geometry={bump} position={[-0.12, 0.36, -depth / 2 - 0.006]}>
            <meshStandardMaterial color={palette.surfaceDark} roughness={0.4} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
