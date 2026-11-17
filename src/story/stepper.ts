import type Lenis from "lenis";
import {
  type CheckpointId,
  checkpointAt,
  checkpoints,
  checkpointY,
  easeInOutSine,
  ON_CHECKPOINT,
  stepTarget,
} from "./checkpoints";
import { storyNow } from "./store";

/*
 * Checkpoint scrolling (opt-in on the rail): in the story, one gesture
 * (wheel, swipe, key) travels to the next checkpoint and lets the animation
 * in between play by itself. Scrolling is continuous by default; holding
 * Shift switches to the other mode for as long as it is held. Below the
 * story the CV scrolls normally.
 *
 * Only the input changes: the document still scrolls, so progress, panels
 * and the CV landing keep following window.scrollY.
 */

/** A new wheel gesture starts after this long without wheel events (ms). */
const GESTURE_GAP = 180;
/** Shortest swipe that counts as a step (px). */
const SWIPE = 40;
/** Trip length when jumping several checkpoints at once (rail, Home/End). */
const JUMP_DURATION = 2.4;
/** Going back is a little quicker than going forward. */
const BACK_FACTOR = 0.7;

interface Options {
  story: () => HTMLElement | null;
  cvId: string;
  lenis: Lenis | null;
}

interface Travel {
  from: number;
  to: number;
  dir: 1 | -1;
}

let controller: { goTo: (id: CheckpointId) => void } | null = null;

/** Travel to a checkpoint (rail marks, the hero's scroll hint). */
export function goToCheckpoint(id: CheckpointId) {
  controller?.goTo(id);
}

const isEditable = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));

const isActivatable = (el: EventTarget | null) =>
  el instanceof HTMLElement && ["BUTTON", "A", "SUMMARY"].includes(el.tagName);

/** Continuous scrolling: the default; Shift switches to the other mode while held. */
const free = (shift: boolean) => (storyNow().scrollMode === "free") !== shift;

/** Start listening for input; returns a stop function. */
export function startStepper({ story, cvId, lenis }: Options): () => void {
  let travel: Travel | null = null;
  let lastWheel = -Infinity;
  let lastDir = 0;
  /** checkpoint we rest on, and where it was, to keep it in place on resize */
  let resting: { index: number; y: number } | null = null;

  const position = () => (lenis ? lenis.scroll : window.scrollY);

  const positions = (): number[] | null => {
    const el = story();
    if (!el) return null;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    return checkpoints.map((cp) => Math.min(max, Math.max(0, checkpointY(cp, el, cvId))));
  };

  const travelTo = (to: number, from: number) => {
    const ys = positions();
    const y = ys?.[to];
    if (y === undefined) return;
    const dir = to >= from ? 1 : -1;
    const single = Math.abs(to - from) <= 1;
    const base = single ? (checkpoints[to]?.duration ?? 1.6) : JUMP_DURATION;
    const duration = dir < 0 ? base * BACK_FACTOR : base;
    resting = null;

    if (!lenis) {
      window.scrollTo({ top: y });
      resting = { index: to, y };
      return;
    }
    const trip: Travel = { from, to, dir };
    travel = trip;
    lenis.scrollTo(y, {
      duration,
      easing: easeInOutSine,
      lock: true,
      force: true,
      onComplete: () => {
        if (travel !== trip) return;
        travel = null;
        resting = { index: to, y };
      },
    });
  };

  const step = (dir: 1 | -1) => {
    if (travel) {
      // turning around mid-trip goes back to where we came from
      if (dir !== travel.dir) travelTo(travel.from, travel.to);
      return;
    }
    const ys = positions();
    if (!ys) return;
    const y = position();
    const target = stepTarget(ys, y, dir);
    if (target === null) return;
    travelTo(target, checkpointAt(ys, y) ?? target - dir);
  };

  /**
   * Whether input in direction `dir` belongs to the checkpoints (true) or
   * scrolls the CV normally (false).
   */
  const inSteps = (dir: number): boolean => {
    if (travel) return true;
    const cvY = positions()?.at(-1);
    if (cvY === undefined) return false;
    const y = position();
    if (y > cvY + ON_CHECKPOINT) return false;
    if (y >= cvY - ON_CHECKPOINT) return dir < 0;
    return true;
  };

  const onWheel = (e: WheelEvent) => {
    if (e.ctrlKey) return; // browser zoom / pinch
    const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (delta === 0) return;
    const dir = delta > 0 ? 1 : -1;

    if (free(e.shiftKey)) {
      resting = null;
      return;
    }
    if (!inSteps(dir)) {
      // in the CV: scroll up no further than its top, the story comes in steps
      const cvY = positions()?.at(-1);
      if (lenis && cvY !== undefined && dir < 0 && lenis.targetScroll + delta < cvY) {
        e.preventDefault();
        e.stopPropagation();
        lenis.scrollTo(cvY, { duration: 0.6 });
        lastWheel = e.timeStamp;
        lastDir = dir;
      }
      return;
    }

    e.preventDefault();
    e.stopPropagation(); // keep it from Lenis
    const fresh = e.timeStamp - lastWheel > GESTURE_GAP || dir !== lastDir;
    lastWheel = e.timeStamp;
    lastDir = dir;
    if (fresh) step(dir);
  };

  let touch: { x: number; y: number; steps: boolean | null } | null = null;

  const onTouchStart = (e: TouchEvent) => {
    const t = e.touches[0];
    touch = e.touches.length === 1 && t ? { x: t.clientX, y: t.clientY, steps: null } : null;
  };

  const onTouchMove = (e: TouchEvent) => {
    const t = e.touches[0];
    if (!touch || !t || e.touches.length !== 1) return;
    if (touch.steps === null) {
      const dy = touch.y - t.clientY;
      if (dy === 0) return;
      touch.steps = !free(false) && inSteps(dy > 0 ? 1 : -1);
      if (!touch.steps) resting = null;
    }
    if (touch.steps && e.cancelable) e.preventDefault();
  };

  const onTouchEnd = (e: TouchEvent) => {
    const t = e.changedTouches[0];
    if (!touch || !t) return;
    const { steps } = touch;
    const dx = touch.x - t.clientX;
    const dy = touch.y - t.clientY;
    touch = null;
    if (steps && Math.abs(dy) > SWIPE && Math.abs(dy) > Math.abs(dx)) step(dy > 0 ? 1 : -1);
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || isEditable(e.target)) return;
    let dir: 1 | -1;
    let jump: number | null = null;
    switch (e.key) {
      case "ArrowDown":
      case "PageDown":
        dir = 1;
        break;
      case "ArrowUp":
      case "PageUp":
        dir = -1;
        break;
      case " ":
        if (isActivatable(e.target)) return;
        dir = e.shiftKey ? -1 : 1;
        break;
      case "Home":
        dir = -1;
        jump = 0;
        break;
      case "End":
        dir = 1;
        jump = checkpoints.length - 1;
        break;
      default:
        return;
    }
    if (free(false) || (jump === null && !inSteps(dir))) return;
    e.preventDefault();
    if (e.repeat) return;
    if (jump === null) {
      step(dir);
    } else {
      const ys = positions();
      if (ys) travelTo(jump, checkpointAt(ys, position()) ?? jump - dir * 2);
    }
  };

  // keep resting on the same checkpoint when sections change height
  const onResize = () => {
    if (!resting || travel) return;
    if (Math.abs(window.scrollY - resting.y) > window.innerHeight / 4) {
      resting = null;
      return;
    }
    const y = positions()?.[resting.index];
    if (y === undefined) return;
    resting = { index: resting.index, y };
    if (lenis) {
      lenis.resize();
      lenis.scrollTo(y, { immediate: true, force: true });
    } else {
      window.scrollTo({ top: y });
    }
  };

  const goTo = (id: CheckpointId) => {
    const ys = positions();
    const to = checkpoints.findIndex((c) => c.id === id);
    if (!ys || to < 0) return;
    const from = checkpointAt(ys, position()) ?? stepTarget(ys, position(), -1) ?? 0;
    travelTo(to, from);
  };

  const active = { passive: false, capture: true } as const;
  document.addEventListener("wheel", onWheel, active);
  document.addEventListener("touchstart", onTouchStart, { passive: true, capture: true });
  document.addEventListener("touchmove", onTouchMove, active);
  document.addEventListener("touchend", onTouchEnd, { passive: true, capture: true });
  window.addEventListener("keydown", onKey);
  window.addEventListener("resize", onResize);
  const self = { goTo };
  controller = self;

  return () => {
    document.removeEventListener("wheel", onWheel, active);
    document.removeEventListener("touchstart", onTouchStart, { capture: true });
    document.removeEventListener("touchmove", onTouchMove, active);
    document.removeEventListener("touchend", onTouchEnd, { capture: true });
    window.removeEventListener("keydown", onKey);
    window.removeEventListener("resize", onResize);
    if (controller === self) controller = null;
  };
}
