import { profile } from "../content/cv";
import { ui } from "../content/ui";
import { useLang } from "../i18n/LangContext";
import { goToCheckpoint } from "../story/stepper";
import styles from "./Hero.module.css";

/** Opening screen, laid over the start of the 3D story. */
export function Hero() {
  const { t } = useLang();
  return (
    <section className={styles.hero} id="top">
      <p className={`mono ${styles.coords}`}>x 0.000 · y 0.000 · z 0.000</p>
      <h1 className={styles.name}>{profile.name}</h1>
      <p className={styles.role}>{t(profile.role)}</p>
      <p className={styles.tagline}>{t(profile.tagline)}</p>
      <a
        className={`mono ${styles.hint}`}
        href="#story"
        onClick={(e) => {
          e.preventDefault();
          goToCheckpoint("apps");
        }}
      >
        {t(ui.scrollHint)} ↓
      </a>
    </section>
  );
}
