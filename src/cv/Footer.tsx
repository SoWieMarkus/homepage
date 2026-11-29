import { profile } from "../content/cv";
import styles from "./Footer.module.css";
import { Imprint } from "./Imprint";

const year = new Date().getFullYear();

/** Page end: copyright, imprint and build revision (contact lives in the hero now). */
export function Footer() {
  return (
    <footer className={`mono ${styles.footer}`}>
      <span>
        © {year} {profile.name}
      </span>
      <span className={styles.end}>
        <Imprint />
        <span>rev. {__BUILD_REV__}</span>
      </span>
    </footer>
  );
}
