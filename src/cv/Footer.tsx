import { profile } from "../content/cv";
import styles from "./Footer.module.css";

const year = new Date().getFullYear();

/** Page end: copyright and build revision (contact lives in the hero now). */
export function Footer() {
  return (
    <footer className={`mono ${styles.footer}`}>
      <span>
        © {year} {profile.name}
      </span>
      <span>rev. {__BUILD_REV__}</span>
    </footer>
  );
}
