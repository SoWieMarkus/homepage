import { education, work } from "../content/cv";
import { byRecency, formatRange } from "../content/dates";
import { ui } from "../content/ui";
import { useLang } from "../i18n/LangContext";
import { SectionTitle } from "../components/SectionTitle";
import { TechChip } from "./TechChip";
import styles from "./Timeline.module.css";

export function Timeline() {
  const { t, lang } = useLang();
  const jobs = work.toSorted(byRecency);
  const schools = education.toSorted(byRecency);

  return (
    <section className={styles.section} aria-labelledby="experience">
      <SectionTitle index="01" title={t(ui.experience)} id="experience" />

      <h3 className={`mono ${styles.group}`}>{t(ui.work)}</h3>
      <ol className={styles.list}>
        {jobs.map((job) => (
          <li key={job.id} className={styles.item}>
            <p className={`mono ${styles.date}`}>{formatRange(job.start, job.end, lang)}</p>
            <div className={styles.body}>
              <h4 className={styles.title}>
                {t(job.role)} <span className={styles.at}>@ {job.company}</span>
              </h4>
              <p className={`mono ${styles.meta}`}>{t(job.location)}</p>
              <p className={styles.text}>{t(job.description)}</p>
              <ul className={styles.chips} aria-label={t(ui.stack)}>
                {job.skills.map((id) => (
                  <li key={id}>
                    <TechChip id={id} />
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ol>

      <h3 className={`mono ${styles.group}`}>{t(ui.education)}</h3>
      <ol className={styles.list}>
        {schools.map((entry) => (
          <li key={entry.id} className={styles.item}>
            <p className={`mono ${styles.date}`}>{formatRange(entry.start, entry.end, lang)}</p>
            <div className={styles.body}>
              <h4 className={styles.title}>
                {t(entry.degree)} <span className={styles.at}>@ {t(entry.institution)}</span>
              </h4>
              <p className={`mono ${styles.meta}`}>{t(entry.location)}</p>
              {entry.details.length > 0 && (
                <dl className={styles.details}>
                  {entry.details.map((d) => (
                    <div key={d.label.en}>
                      <dt className="mono">{t(d.label)}</dt>
                      <dd>
                        {t(d.value)}
                        {d.href && (
                          <>
                            {" "}
                            <a
                              className={`mono ${styles.link}`}
                              href={d.href}
                              target="_blank"
                              rel="noreferrer"
                            >
                              {t(ui.code)} ↗
                            </a>
                          </>
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
