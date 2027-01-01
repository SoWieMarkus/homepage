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
      <a className={styles.brand} href="#top" aria-label={profile.name}>
        <Logo size={26} />
      </a>
      <nav className={styles.nav}>
        <a href="#cv">{t(ui.cv)}</a>
        <button type="button" lang={other} onClick={() => setLang(other)} aria-label={t(ui.switchLang)}>
          {other === "de" ? "Deutsch" : "English"}
        </button>
      </nav>
    </header>
  );
}
