import { profile } from "../content/cv";
import { ui } from "../content/ui";
import { useLang } from "../i18n/LangContext";
import { goTo, useDirector } from "../stage/director";
import styles from "./Hero.module.css";

/** Opening screen: who I am and how to reach me, with the phone (on the stage) beside it. */
export function Hero() {
  const { t } = useLang();
  const { email, github, linkedin } = profile.socials;
  // the welcome text steps aside as soon as the story starts (one small scroll)
  const here = useDirector((s) => s.target === 0);
  return (
    <section className={styles.hero} id="top" data-scene="phone">
      <div className={styles.text} data-away={!here || undefined}>
        <div className={styles.head}>
          <img className={styles.photo} src={profile.picture} alt="" width={112} height={112} />
          <h1 className={styles.name}>{profile.name}</h1>
        </div>
        <p className={styles.role}>{profile.role}</p>
        <ul className={`mono ${styles.links}`}>
          <li>
            <a href={`mailto:${email}`}>
              <span className={styles.full}>{email}</span>
              <span className={styles.short}>E-Mail</span>
            </a>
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
