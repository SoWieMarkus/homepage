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
    <div className={styles.timeline}>
      <section aria-labelledby="work">
        <SectionTitle title={t(ui.work)} id="work" />
        <ol className={styles.list}>
          {jobs.map((job) => (
            <li key={job.id} className={styles.item}>
              <p className={styles.date}>{formatRange(job.start, job.end, lang)}</p>
              <div className={styles.body}>
                <h3 className={styles.title}>{t(job.role)}</h3>
                <p className={styles.meta}>
                  {job.company}
                  {job.location && `, ${t(job.location)}`}
                </p>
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
      </section>

      <section aria-labelledby="education">
        <SectionTitle title={t(ui.education)} id="education" />
        <ol className={styles.list}>
          {schools.map((entry) => (
            <li key={entry.id} className={styles.item}>
              <p className={styles.date}>{formatRange(entry.start, entry.end, lang)}</p>
              <div className={styles.body}>
                <h3 className={styles.title}>{t(entry.degree)}</h3>
                <p className={styles.meta}>
                  {t(entry.institution)}
                  {entry.location && `, ${t(entry.location)}`}
                </p>
                {entry.details.length > 0 && (
                  <dl className={styles.details}>
                    {entry.details.map((d) => (
                      <div key={d.label.en}>
                        <dt>{t(d.label)}</dt>
                        <dd>
                          {t(d.value)}
                          {d.href && (
                            <>
                              {" "}
                              <a className={styles.link} href={d.href} target="_blank" rel="noreferrer">
                                {t(ui.code)}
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
    </div>
  );
}
