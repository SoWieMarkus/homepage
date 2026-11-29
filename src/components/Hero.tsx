import { profile } from "../content/cv";
import { ui } from "../content/ui";
import { TechChip } from "../cv/TechChip";
import { useLang } from "../i18n/LangContext";
import styles from "./Hero.module.css";

/** Opening screen: who I am, where I come from and how to reach me, with the phone (on the stage) beside it. */
export function Hero() {
  const { t } = useLang();
  const { email, github, linkedin } = profile.socials;
  return (
    <section className={styles.hero} id="top" data-scene="phone">
      <div className={styles.text}>
        <div className={styles.head}>
          <img className={styles.photo} src={profile.picture} alt="" width={112} height={112} />
          <h1 className={styles.name}>{profile.name}</h1>
        </div>
        <p className={styles.role}>{profile.role}</p>
        <p className={styles.tagline}>{t(profile.tagline)}</p>
        <ul className={styles.skills} aria-label={t(ui.stack)}>
          {profile.skills.map((id) => (
            <li key={id}>
              <TechChip id={id} />
            </li>
          ))}
        </ul>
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
        <a className={`mono ${styles.hint}`} href="#story">
          {t(ui.scrollHint)} ↓
        </a>
      </div>
    </section>
  );
}
