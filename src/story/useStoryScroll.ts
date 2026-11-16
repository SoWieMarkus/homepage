import Lenis from "lenis";
import { type RefObject, useEffect } from "react";
import { chapterWeights } from "../content/story";
import { detectQuality, reducedMotionQuery } from "./environment";
import { clamp01, storyOffset, storyProgress } from "./progress";
import { storyNow } from "./store";

let lenis: Lenis | null = null;

/** Scroll to a document position, smoothly unless the user prefers reduced motion. */
export function scrollToY(y: number) {
  if (lenis) lenis.scrollTo(y, { duration: 1.6 });
  else window.scrollTo({ top: y });
}

/**
 * Smooth scrolling (Lenis) plus the scroll → story progress mapping.
 * `story` wraps the chapter sections, `cv` is where the story lands.
 */
export function useStoryScroll(story: RefObject<HTMLElement | null>, cvId: string) {
  useEffect(() => {
    const { setScroll, setEnvironment } = storyNow();
    const query = reducedMotionQuery();

    const setup = () => {
      lenis?.destroy();
      lenis = query.matches ? null : new Lenis({ autoRaf: true, anchors: { offset: -56 } });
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
      lenis?.destroy();
      lenis = null;
    };
  }, [story, cvId]);
}

/** Document Y at which chapter `index` sits nicely in view. */
export function chapterScrollY(story: HTMLElement, index: number): number {
  const rect = story.getBoundingClientRect();
  return (
    rect.top +
    window.scrollY +
    storyOffset(index + 0.3, chapterWeights) * rect.height -
    window.innerHeight / 2
  );
}
