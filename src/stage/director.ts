import { useEffect } from "react";
import { create } from "zustand";
import { applyAmbient, mixAmbient } from "./ambient";
import { detectQuality, type Quality, reducedMotionQuery } from "./environment";
import { advance, type Flow, rest, resting, sectionAt, sectionWhileScrolling } from "./flow";
import { type SceneId, sceneIndex, SCENES } from "./scenes";
import { HANDOFF_DURATION, isHandoff } from "./scenes/phone/flight";

/** Seconds a scene-to-scene transition takes (reduced motion: a quick cut). */
const DURATION = 2.4;
const DURATION_REDUCED = 0.35;
/**
 * A section takes over once its top passes this share of the viewport height:
 * low on the screen, so its text comes up from the bottom edge with its scene.
 */
const THRESHOLD = 0.8;
/** Scrolling back up, a section lets go once its top sinks below this share of the viewport. */
const THRESHOLD_BACK = 0.4;

interface DirectorState {
  flow: Flow;
  /** Scene the page wants to show (from scrolling or a jump). */
  target: number;
  /** Stage clock in seconds. */
  clock: number;
  /** Clock value at which each scene last started building up. */
  startedAt: number[];
  reducedMotion: boolean;
  quality: Quality;
}

export const useDirector = create<DirectorState>(() => ({
  flow: rest(0),
  target: 0,
  clock: 0,
  startedAt: SCENES.map(() => 0),
  reducedMotion: false,
  quality: "high",
}));

/** Read without subscribing, for use inside useFrame. */
export const directorNow = () => useDirector.getState();

/** Seconds scene `i` has been running (its own animation clock). */
export function sceneTime(i: number): number {
  const s = directorNow();
  return s.clock - (s.startedAt[i] ?? 0);
}

function tick(dt: number, clock: number) {
  const s = directorNow();
  const duration = s.reducedMotion ? DURATION_REDUCED : isHandoff(s.flow) ? HANDOFF_DURATION : DURATION;
  const flow = advance(s.flow, s.target, dt, duration);

  let startedAt = s.startedAt;
  // a fresh transition (not a reversal) restarts the arriving scene's animation:
  // the rider is already pedalling while the phone flies onto the bar
  if (resting(s.flow) && !resting(flow)) startedAt = s.startedAt.with(flow.to, clock);
  useDirector.setState({ flow, clock, startedAt });
  const from = SCENES[flow.from] ?? "phone";
  const to = SCENES[flow.to] ?? "phone";
  if (!resting(flow) || !resting(s.flow)) applyAmbient(mixAmbient(from, to, resting(flow) ? 1 : flow.t));
}

// --- scroll → target ---------------------------------------------------------

let lockedUntil = 0;
/** Until then, scrolling places the stage directly (the browser restoring the position on reload). */
let snapUntil = 0;

function sections(): HTMLElement[] {
  return SCENES.map((id) => document.querySelector<HTMLElement>(`[data-scene="${id}"]`)).filter(
    (el): el is HTMLElement => el !== null,
  );
}

let lastY = 0;

function readScroll() {
  const now = performance.now();
  const y = window.scrollY;
  const direction = y < lastY ? -1 : 1;
  lastY = y;
  if (now < lockedUntil) return;
  const tops = sections().map((el) => el.getBoundingClientRect().top);
  const h = window.innerHeight;
  const settling = now < snapUntil;
  const target = settling
    ? sectionAt(tops, h * THRESHOLD)
    : sectionWhileScrolling(tops, directorNow().target, direction, {
        down: h * THRESHOLD,
        up: h * THRESHOLD_BACK,
      });
  if (settling) {
    // the scene starts right here, so its own animation starts from the top
    const s = directorNow();
    useDirector.setState({ target, flow: rest(target), startedAt: s.startedAt.with(target, s.clock) });
    const id = SCENES[target] ?? "phone";
    applyAmbient(mixAmbient(id, id, 1));
  } else if (target !== directorNow().target) useDirector.setState({ target });
}

/** Jump to a scene (phone apps, rail): scroll there and play one transition. */
export function goTo(id: SceneId) {
  const el = document.querySelector<HTMLElement>(`[data-scene="${id}"]`);
  const target = sceneIndex(id);
  const { reducedMotion } = directorNow();
  // ignore the sections we pass on the way
  lockedUntil = performance.now() + (reducedMotion ? 100 : 1400);
  useDirector.setState({ target });
  if (el) {
    const offset = id === "cv" ? 56 : 0;
    const top = el.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top, behavior: reducedMotion ? "auto" : "smooth" });
  }
  window.setTimeout(readScroll, reducedMotion ? 120 : 1450);
}

/** Runs the stage clock and listens to scrolling. Mount once. */
export function useDirectorClock() {
  useEffect(() => {
    const motion = reducedMotionQuery();
    const env = () => useDirector.setState({ reducedMotion: motion.matches, quality: detectQuality() });
    env();
    motion.addEventListener("change", env);

    // start on the right scene without a transition, also after a reload mid-page
    snapUntil = performance.now() + 700;
    readScroll();

    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      // clamp long gaps (background tab) so transitions don't jump
      tick(Math.min(0.25, (now - last) / 1000), now / 1000);
      last = now;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    window.addEventListener("scroll", readScroll, { passive: true });
    window.addEventListener("resize", readScroll);
    return () => {
      cancelAnimationFrame(raf);
      motion.removeEventListener("change", env);
      window.removeEventListener("scroll", readScroll);
      window.removeEventListener("resize", readScroll);
    };
  }, []);
}
