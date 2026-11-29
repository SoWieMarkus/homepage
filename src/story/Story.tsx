import { lazy, Suspense, useState } from "react";
import { chapters } from "../content/story";
import type { ChapterId } from "../content/types";
import { useLang } from "../i18n/LangContext";
import { useDirector, useDirectorClock } from "../stage/director";
import { hasWebGL } from "../stage/environment";
import { type SceneId, sceneIndex } from "../stage/scenes";
import styles from "./Story.module.css";

const Stage = lazy(() => import("../stage/Stage"));

/** Which stage scene tells each chapter (the first one is the hero's phone). */
const SCENE_OF: Partial<Record<ChapterId, SceneId>> = { thesis: "bike", twins: "twin", cloud: "cloud" };

/**
 * One page section per scene. Scrolling past a section's edge only *starts*
 * the next scene; the stage plays it at its own pace.
 */
export function Story() {
  const { t } = useLang();
  const [webgl] = useState(hasWebGL);
  useDirectorClock();
  const target = useDirector((s) => s.target);

  return (
    <>
      {webgl && (
        <Suspense fallback={null}>
          <Stage />
        </Suspense>
      )}
      <div className={styles.story} id="story" data-static={!webgl || undefined}>
        {chapters.map((chapter, i) => {
          const scene = SCENE_OF[chapter.id];
          if (!scene) return null;
          return (
            <section
              key={chapter.id}
              data-scene={scene}
              className={styles.chapter}
              aria-labelledby={`chapter-${chapter.id}`}
            >
              <div className={styles.panel} data-active={target === sceneIndex(scene) || !webgl}>
                <p className={`mono ${styles.kicker}`}>
                  <span>{chapter.kicker ? t(chapter.kicker) : String(i + 1).padStart(2, "0")}</span>
                  <span>{chapter.year}</span>
                </p>
                <h2 id={`chapter-${chapter.id}`} className={styles.title}>
                  {t(chapter.title)}
                </h2>
                <p className={styles.text}>{t(chapter.text)}</p>
                {chapter.links.length > 0 && (
                  <ul className={`mono ${styles.links}`}>
                    {chapter.links.map((link) => (
                      <li key={link.href}>
                        <a href={link.href} target="_blank" rel="noreferrer">
                          {link.label} ↗
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
