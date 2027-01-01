import { useState } from "react";
import { SectionTitle } from "../components/SectionTitle";
import { visibleProjects } from "../content/cv";
import { byStart, formatRange } from "../content/dates";
import type { Localized } from "../content/types";
import { ui } from "../content/ui";
import { useLang } from "../i18n/LangContext";
import styles from "./Projects.module.css";
import { TechChip } from "./TechChip";

const projects = visibleProjects.toSorted(byStart);
/** Projects shown before "Show all": two rows on a wide screen. */
const FIRST = 6;

/** Names the place a project's link leads to. */
function linkLabel(url: string): Localized {
  const host = new URL(url).hostname;
  if (host === "play.google.com") return { de: "Google Play", en: "Google Play" };
  if (host === "www.linkedin.com") return { de: "LinkedIn-Beitrag", en: "LinkedIn post" };
  return ui.website;
}

export function Projects() {
  const { t, lang } = useLang();
  const [all, setAll] = useState(false);
  const shown = all ? projects : projects.slice(0, FIRST);

  return (
    <section className={styles.section} aria-labelledby="projects">
      <SectionTitle title={t(ui.projects)} id="projects" />

      <ul className={styles.grid} id="project-list">
        {shown.map((project) => {
          return (
            <li key={project.id} className={styles.card}>
              <div className={styles.cardBody}>
                <div className={styles.head}>
                  <img
                    src={project.thumbnail}
                    alt=""
                    width={48}
                    height={48}
                    loading="lazy"
                    className={`${styles.icon} ${project.thumbnail.endsWith(".svg") ? styles.contain : ""}`}
                  />
                  <div className={styles.headText}>
                    <h3 className={styles.title}>{project.title}</h3>
                    <p className={styles.meta}>
                      <span>{t(project.kind)}</span>
                      <span>{formatRange(project.start, project.end, lang)}</span>
                    </p>
                  </div>
                </div>
                <p className={styles.text}>{t(project.description)}</p>
                {project.screenshots && project.screenshots.length > 0 && (
                  <ul className={styles.shots}>
                    {project.screenshots.map((src) => (
                      <li key={src}>
                        <a
                          href={src}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`${project.title}: ${t(ui.screenshot)}`}
                        >
                          <img src={src} alt="" loading="lazy" />
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
                <ul className={styles.chips}>
                  {project.skills.map((id) => (
                    <li key={id}>
                      <TechChip id={id} />
                    </li>
                  ))}
                </ul>
                {(project.repository || project.url) && (
                  <p className={styles.links}>
                    {project.repository && (
                      <a href={project.repository} target="_blank" rel="noreferrer">
                        {t(ui.code)}
                      </a>
                    )}
                    {project.url && (
                      <a href={project.url} target="_blank" rel="noreferrer">
                        {t(linkLabel(project.url))}
                      </a>
                    )}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {projects.length > FIRST && (
        <button
          type="button"
          className={styles.more}
          aria-expanded={all}
          aria-controls="project-list"
          onClick={() => setAll(!all)}
        >
          {t(all ? ui.showLess : ui.showAll)}
        </button>
      )}
    </section>
  );
}
