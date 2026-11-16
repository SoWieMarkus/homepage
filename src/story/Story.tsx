import { type CSSProperties, lazy, Suspense, useEffect, useRef, useState } from "react";
import { chapters } from "../content/story";
import { useLang } from "../i18n/LangContext";
import { hasWebGL } from "./environment";
import { hallPresence } from "../world/chapters/cloud/timing";
import { panelOpacity } from "./progress";
import { ProgressRail } from "./ProgressRail";
import { useStory } from "./store";
import styles from "./Story.module.css";
import { useStoryScroll } from "./useStoryScroll";

const World = lazy(() => import("../world/World"));

/** The scroll-driven story: chapter texts on the left, the 3D world behind. */
export function Story() {
  const { t } = useLang();
  const story = useRef<HTMLDivElement>(null);
  const panels = useRef<(HTMLDivElement | null)[]>([]);
  const [webgl] = useState(hasWebGL);
  useStoryScroll(story, "cv");

  // fade panels from the store without re-rendering on every scroll event
  useEffect(() => {
    const narrow = window.matchMedia("(max-width: 767px)");
    const apply = (p: number) =>
      panels.current.forEach((el, i) => {
        if (!el) return;
        // phones have no room for both: the Cortex console takes over in the hall
        const hall = narrow.matches ? hallPresence(p) : 0;
        const o = panelOpacity(p, i, chapters.length) * (1 - hall);
        el.style.opacity = String(o);
        el.style.visibility = o > 0.01 ? "visible" : "hidden";
      });
    apply(useStory.getState().progress);
    return useStory.subscribe((s) => apply(s.progress));
  }, []);

  return (
    <>
      {webgl && (
        <Suspense fallback={null}>
          <World />
        </Suspense>
      )}
      <ProgressRail story={story} />
      <div ref={story} className={styles.story} id="story">
        {chapters.map((chapter, i) => (
          <section
            key={chapter.id}
            className={styles.chapter}
            style={{ "--scroll": chapter.scroll } as CSSProperties}
            aria-labelledby={`chapter-${chapter.id}`}
          >
            <div
              className={styles.panel}
              ref={(el) => {
                panels.current[i] = el;
              }}
            >
              <p className={`mono ${styles.kicker}`}>
                <span>{String(i + 1).padStart(2, "0")}</span>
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
        ))}
      </div>
      {/* room to play with the last scene (the Cortex demo) before the CV arrives */}
      <div className={styles.coda} aria-hidden="true" />
    </>
  );
}
