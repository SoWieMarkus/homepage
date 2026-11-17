import Lenis from "lenis";
import { type RefObject, useEffect } from "react";
import { chapterWeights } from "../content/story";
import { detectQuality, reducedMotionQuery } from "./environment";
import { clamp01, storyProgress } from "./progress";
import { startStepper } from "./stepper";
import { storyNow } from "./store";

/**
 * Smooth scrolling (Lenis), checkpoint stepping and the scroll → story
 * progress mapping. `story` wraps the chapter sections, `cv` is where the
 * story lands.
 */
export function useStoryScroll(story: RefObject<HTMLElement | null>, cvId: string) {
  useEffect(() => {
    const { setScroll, setEnvironment } = storyNow();
    const query = reducedMotionQuery();
    let lenis: Lenis | null = null;
    let stopStepper = () => {};

    const setup = () => {
      stopStepper();
      lenis?.destroy();
      // "both": Shift + wheel arrives as deltaX on Windows and still scrolls freely
      lenis = query.matches
        ? null
        : new Lenis({ autoRaf: true, anchors: { offset: -56 }, gestureOrientation: "both" });
      stopStepper = startStepper({ story: () => story.current, cvId, lenis });
      setEnvironment(query.matches, detectQuality());
    };

    const update = () => {
      const el = story.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const top = rect.top + window.scrollY;
      const progress = storyProgress(window.scrollY, top, rect.height, window.innerHeight, chapterWeights);
      const cvTop = document.getElementById(cvId)?.getBoundingClientRect().top ?? Infinity;
      setScroll(progress, clamp01(1 - cvTop / window.innerHeight));
    };

    setup();
    update();
    query.addEventListener("change", setup);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      query.removeEventListener("change", setup);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      stopStepper();
      lenis?.destroy();
    };
  }, [story, cvId]);
}
