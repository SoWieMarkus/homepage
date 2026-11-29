import { profile } from "../content/cv";
import { ui } from "../content/ui";
import { useLang } from "../i18n/LangContext";
import { goTo, useDirector } from "../stage/director";
import styles from "./Hero.module.css";

/** Opening screen: the welcome text, with the phone (on the stage) beside it. */
export function Hero() {
  const { t } = useLang();
  // the welcome text steps aside as soon as the story starts (one small scroll)
  const here = useDirector((s) => s.target === 0);
  return (
    <section className={styles.hero} id="top" data-scene="phone">
      <div className={styles.text} data-away={!here || undefined}>
        <p className={`mono ${styles.coords}`}>x 0.000 · y 0.000 · z 0.000</p>
        <h1 className={styles.name}>{profile.name}</h1>
        <p className={styles.role}>{t(profile.role)}</p>
        <p className={styles.tagline}>{t(profile.tagline)}</p>
        <a
          className={`mono ${styles.hint}`}
          href="#story"
          onClick={(e) => {
            e.preventDefault();
            goTo("bike");
          }}
        >
          {t(ui.scrollHint)} ↓
        </a>
      </div>
    </section>
  );
}
