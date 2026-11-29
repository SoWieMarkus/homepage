import { useEffect, useRef } from "react";
import { create } from "zustand";
import { education, profile, work } from "../content/cv";
import { byRecency, formatRange } from "../content/dates";
import { ui } from "../content/ui";
import { useLang } from "../i18n/LangContext";
import { goTo } from "../stage/director";
import styles from "./CvOverlay.module.css";

/** Whether the CV overlay (opened from the phone's CV app) is up. */
export const useCvOverlay = create<{ open: boolean }>(() => ({ open: false }));
export const openCvOverlay = () => useCvOverlay.setState({ open: true });
const close = () => useCvOverlay.setState({ open: false });

/** The CV at a glance, over the stage; the full page is one click further. */
export function CvOverlay() {
  const { t, lang } = useLang();
  const open = useCvOverlay((s) => s.open);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  // a click on the backdrop (the dialog itself, outside the panel) closes it; Escape does too
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    const onClick = (e: MouseEvent) => {
      if (e.target === d) close();
    };
    d.addEventListener("click", onClick);
    return () => d.removeEventListener("click", onClick);
  }, []);

  const jobs = work.toSorted(byRecency);
  const schools = education.toSorted(byRecency);
  const { email, github, linkedin } = profile.socials;

  return (
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="cv-overlay-title" onClose={close}>
      <div className={styles.panel}>
        <header className={styles.head}>
          <img src={profile.picture} alt="" width={56} height={56} className={styles.photo} />
          <div>
            <p className={`mono ${styles.kicker}`}>{t(ui.cvOverlayTitle)}</p>
            <h2 id="cv-overlay-title" className={styles.name}>
              {profile.name}
            </h2>
            <p className={styles.role}>{t(profile.role)}</p>
          </div>
          <button type="button" className={`mono ${styles.close}`} onClick={close} aria-label={t(ui.close)}>
            ✕
          </button>
        </header>

        <h3 className={`mono ${styles.group}`}>{t(ui.work)}</h3>
        <ol className={styles.list}>
          {jobs.map((job) => (
            <li key={job.id}>
              <span className={`mono ${styles.date}`}>{formatRange(job.start, job.end, lang)}</span>
              <span>
                {t(job.role)} <span className={styles.at}>@ {job.company}</span>
              </span>
            </li>
          ))}
        </ol>

        <h3 className={`mono ${styles.group}`}>{t(ui.education)}</h3>
        <ol className={styles.list}>
          {schools.map((entry) => (
            <li key={entry.id}>
              <span className={`mono ${styles.date}`}>{formatRange(entry.start, entry.end, lang)}</span>
              <span>
                {t(entry.degree)} <span className={styles.at}>@ {t(entry.institution)}</span>
              </span>
            </li>
          ))}
        </ol>

        <footer className={styles.foot}>
          <ul className={`mono ${styles.links}`}>
            <li>
              <a href={`mailto:${email}`}>{email}</a>
            </li>
            <li>
              <a href={github} target="_blank" rel="noreferrer">
                GitHub ↗
              </a>
            </li>
            <li>
              <a href={linkedin} target="_blank" rel="noreferrer">
                LinkedIn ↗
              </a>
            </li>
          </ul>
          <button
            type="button"
            className={`mono ${styles.full}`}
            onClick={() => {
              close();
              goTo("cv");
            }}
          >
            {t(ui.fullCv)} ↓
          </button>
        </footer>
      </div>
    </dialog>
  );
}
