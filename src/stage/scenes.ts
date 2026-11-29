/** The stage's scenes, in page order. Each one owns a section of the page. */
export const SCENES = ["phone", "bike", "twin", "cloud", "cv"] as const;
export type SceneId = (typeof SCENES)[number];

export const sceneIndex = (id: SceneId) => SCENES.indexOf(id);
