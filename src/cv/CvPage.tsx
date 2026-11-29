import styles from "./CvPage.module.css";
import { Footer } from "./Footer";
import { Projects } from "./Projects";
import { Timeline } from "./Timeline";

export function CvPage() {
  return (
    <main className={styles.page} id="cv" data-scene="cv">
      <Timeline />
      <Projects />
      <Footer />
    </main>
  );
}
