import { useMemo, useState } from "react";
import { SectionTitle } from "../components/SectionTitle";
import { visibleProjects } from "../content/cv";
import { byRecency, formatRange } from "../content/dates";
import { ui } from "../content/ui";
import { useLang } from "../i18n/LangContext";
import styles from "./Projects.module.css";
import { groupStack } from "./stack";
import { TechChip } from "./TechChip";

export function Projects() {
  const { t, lang } = useLang();
  const [selected, setSelected] = useState<string | null>(null);
  const projects = useMemo(() => visibleProjects.toSorted(byRecency), []);
  const stack = useMemo(() => groupStack(projects), [projects]);

  const toggle = (id: string) => setSelected((current) => (current === id ? null : id));

  return (
    <section className={styles.section} aria-labelledby="projects">
      <SectionTitle index="02" title={t(ui.projects)} id="projects" />

      <div className={styles.stack}>
        <div className={styles.stackHead}>
          <h3 className="mono">{t(ui.stack)}</h3>
          <p className={styles.hint}>{t(ui.stackHint)}</p>
          {selected && (
            <button type="button" className={`mono ${styles.clear}`} onClick={() => setSelected(null)}>
              × {t(ui.clearFilter)}
            </button>
          )}
        </div>
        <dl className={styles.groups}>
          {stack.map((group) => (
            <div key={group.category} className={styles.group}>
              <dt className="mono">{t(ui.category[group.category])}</dt>
              <dd>
                {group.items.map(({ id, count }) => (
                  <TechChip key={id} id={id} count={count} active={selected === id} onSelect={toggle} />
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <ul className={styles.grid}>
        {projects.map((project) => {
          const match = selected !== null && project.skills.includes(selected);
          const state = selected === null ? "" : match ? styles.match : styles.dim;
          return (
            <li key={project.id} className={`${styles.card} ${state}`}>
              <div className={styles.thumb}>
                <img
                  src={project.thumbnail}
                  alt=""
                  loading="lazy"
                  className={project.thumbnail.endsWith(".svg") ? styles.contain : undefined}
                />
              </div>
              <div className={styles.cardBody}>
                <p className={`mono ${styles.meta}`}>
                  <span>{t(project.kind)}</span>
                  <span>{formatRange(project.start, project.end, lang)}</span>
                </p>
                <h3 className={styles.title}>{project.title}</h3>
                <p className={styles.text}>{t(project.description)}</p>
                <ul className={styles.chips}>
                  {project.skills.map((id) => (
                    <li key={id}>
                      <TechChip id={id} active={selected === id} onSelect={toggle} />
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
