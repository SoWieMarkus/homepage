import { profile } from "../content/cv";
import styles from "./Footer.module.css";
import { Imprint } from "./Imprint";

const year = new Date().getFullYear();

/** Page end: copyright and imprint (contact lives in the hero). */
export function Footer() {
  return (
    <footer className={styles.footer}>
      <span>
        © {year} {profile.name}
      </span>
      <Imprint />
    </footer>
  );
}
