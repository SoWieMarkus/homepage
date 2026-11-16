import { profile } from "../content/cv";
import { ui } from "../content/ui";
import { useLang } from "../i18n/LangContext";
import { Logo } from "./Logo";
import styles from "./Header.module.css";

export function Header() {
  const { lang, setLang, t } = useLang();
  const other = lang === "de" ? "en" : "de";

  return (
    <header className={styles.header}>
      <a className={styles.brand} href="#top">
        <Logo size={22} />
        <span className="mono">{profile.name}</span>
      </a>
      <nav className={styles.nav}>
        <a className={`mono ${styles.skip}`} href="#cv">
          {t(ui.skipToCv)} ↓
        </a>
        <button
          type="button"
          className={`mono ${styles.lang}`}
          onClick={() => setLang(other)}
          aria-label={t(ui.switchLang)}
        >
          <span className={lang === "de" ? styles.active : undefined}>DE</span>
          <span aria-hidden="true">/</span>
          <span className={lang === "en" ? styles.active : undefined}>EN</span>
        </button>
      </nav>
    </header>
  );
}
