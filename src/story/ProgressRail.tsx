import type { CSSProperties, RefObject } from "react";
import { chapters } from "../content/story";
import { useLang } from "../i18n/LangContext";
import { useStory } from "./store";
import styles from "./ProgressRail.module.css";
import { chapterScrollY, scrollToY } from "./useStoryScroll";

const cvLabel = { de: "Lebenslauf", en: "CV" };

/** Thin timeline with year marks; click a mark to jump to that chapter. */
export function ProgressRail({ story }: { story: RefObject<HTMLElement | null> }) {
  const { t } = useLang();
  const progress = useStory((s) => s.progress);
  const landing = useStory((s) => s.landing);
  const count = chapters.length;
  // chapters fill the rail up to the last mark, landing fills the rest
  const fill = (Math.min(progress, count - 1) + landing) / count;
  const active = landing > 0.5 ? count : Math.min(count - 1, Math.floor(progress));

  const go = (index: number) => {
    if (index === count) {
      const cv = document.getElementById("cv");
      if (cv) scrollToY(cv.getBoundingClientRect().top + window.scrollY - 56);
    } else if (story.current) {
      scrollToY(chapterScrollY(story.current, index));
    }
  };

  // the CV has its own navigation; get out of its way once it fills the screen
  const away = landing > 0.85;
  const marks = [...chapters.map((c) => c.year), t(cvLabel)];

  return (
    <nav
      className={`${styles.rail} ${away ? styles.away : ""}`}
      aria-label="Timeline"
      aria-hidden={away || undefined}
    >
      <div className={styles.track} aria-hidden="true">
        <div className={styles.fill} style={{ "--fill": fill } as CSSProperties} />
      </div>
      <ol className={styles.marks}>
        {marks.map((label, i) => (
          <li key={label} style={{ top: `${(i / count) * 100}%` }}>
            <button
              type="button"
              className={`mono ${styles.mark} ${i === active ? styles.active : ""} ${i <= active ? styles.passed : ""}`}
              aria-current={i === active ? "step" : undefined}
              onClick={() => go(i)}
              tabIndex={away ? -1 : undefined}
            >
              {label}
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
