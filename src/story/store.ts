import { create } from "zustand";

export type Quality = "high" | "low";

interface StoryState {
  /** Story progress in chapter units, see storyProgress(). */
  progress: number;
  /** 0 while in the story, 1 once the CV fills the screen. */
  landing: number;
  reducedMotion: boolean;
  quality: Quality;
  setScroll: (progress: number, landing: number) => void;
  setEnvironment: (reducedMotion: boolean, quality: Quality) => void;
}

export const useStory = create<StoryState>((set) => ({
  progress: 0,
  landing: 0,
  reducedMotion: false,
  quality: "high",
  setScroll: (progress, landing) => set({ progress, landing }),
  setEnvironment: (reducedMotion, quality) => set({ reducedMotion, quality }),
}));

/** Read without subscribing, for use inside useFrame. */
export const storyNow = () => useStory.getState();
