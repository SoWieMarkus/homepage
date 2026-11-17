import { create } from "zustand";

export type Quality = "high" | "low";

/** "steps": one gesture = one checkpoint; "free": continuous scrolling. */
export type ScrollMode = "steps" | "free";

const MODE_KEY = "story-scroll-mode-v2";

function storedMode(): ScrollMode {
  try {
    return localStorage.getItem(MODE_KEY) === "steps" ? "steps" : "free";
  } catch {
    return "free";
  }
}

interface StoryState {
  /** Story progress in chapter units, see storyProgress(). */
  progress: number;
  /** 0 while in the story, 1 once the CV fills the screen. */
  landing: number;
  reducedMotion: boolean;
  quality: Quality;
  scrollMode: ScrollMode;
  setScroll: (progress: number, landing: number) => void;
  setEnvironment: (reducedMotion: boolean, quality: Quality) => void;
  setScrollMode: (mode: ScrollMode) => void;
}

export const useStory = create<StoryState>((set) => ({
  progress: 0,
  landing: 0,
  reducedMotion: false,
  quality: "high",
  scrollMode: storedMode(),
  setScroll: (progress, landing) => set({ progress, landing }),
  setEnvironment: (reducedMotion, quality) => set({ reducedMotion, quality }),
  setScrollMode: (scrollMode) => {
    try {
      localStorage.setItem(MODE_KEY, scrollMode);
    } catch {
      // private mode or blocked storage: the choice just isn't remembered
    }
    set({ scrollMode });
  },
}));

/** Read without subscribing, for use inside useFrame. */
export const storyNow = () => useStory.getState();
