import { useCallback } from "react";
import { chapters } from "../../content/story";
import { chapterReveal, type Reveal } from "../../story/progress";
import { storyNow } from "../../story/store";

/** Per-frame reveal getter for chapter `index` (reads the store without re-rendering). */
export function useChapterReveal(index: number): () => Reveal {
  return useCallback(() => {
    const { progress, reducedMotion } = storyNow();
    return chapterReveal(progress, index, chapters.length, reducedMotion);
  }, [index]);
}
