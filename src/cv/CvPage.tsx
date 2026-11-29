import { Contact } from "./Contact";
import styles from "./CvPage.module.css";
import { Projects } from "./Projects";
import { Timeline } from "./Timeline";

export function CvPage() {
  return (
    <main className={styles.page} id="cv" data-scene="cv">
      <Timeline />
      <Projects />
      <Contact />
    </main>
  );
}
