import { SectionTitle } from "../components/SectionTitle";
import { profile } from "../content/cv";
import { ui } from "../content/ui";
import { useLang } from "../i18n/LangContext";
import styles from "./Contact.module.css";

const year = new Date().getFullYear();

export function Contact() {
  const { t } = useLang();
  const { email, github, linkedin } = profile.socials;
  return (
    <section className={styles.section} aria-labelledby="contact">
      <SectionTitle index="03" title={t(ui.contact)} id="contact" />
      <div className={styles.row}>
        <img className={styles.photo} src={profile.picture} alt={profile.name} width={120} height={120} />
        <div className={styles.body}>
          <p className={styles.text}>{t(ui.contactText)}</p>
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
        </div>
      </div>
      <footer className={`mono ${styles.footer}`}>
        <span>
          © {year} {profile.name}
        </span>
        <span>rev. {__BUILD_REV__}</span>
      </footer>
    </section>
  );
}
