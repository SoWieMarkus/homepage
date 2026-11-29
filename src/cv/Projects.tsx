import { useMemo } from "react";
import { SectionTitle } from "../components/SectionTitle";
import { visibleProjects } from "../content/cv";
import { byRecency, formatRange } from "../content/dates";
import { ui } from "../content/ui";
import { useLang } from "../i18n/LangContext";
import styles from "./Projects.module.css";
import { TechChip } from "./TechChip";

export function Projects() {
  const { t, lang } = useLang();
  const projects = useMemo(() => visibleProjects.toSorted(byRecency), []);

  return (
    <section className={styles.section} aria-labelledby="projects">
      <SectionTitle index="02" title={t(ui.projects)} id="projects" />

      <ul className={styles.grid}>
        {projects.map((project) => {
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
                    <p className={`mono ${styles.meta}`}>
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
                  <p className={`mono ${styles.links}`}>
                    {project.repository && (
                      <a href={project.repository} target="_blank" rel="noreferrer">
                        {t(ui.code)} ↗
                      </a>
                    )}
                    {project.url && (
                      <a href={project.url} target="_blank" rel="noreferrer">
                        {t(ui.visit)} ↗
                      </a>
                    )}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
