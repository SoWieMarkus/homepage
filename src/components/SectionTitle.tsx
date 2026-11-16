import styles from "./SectionTitle.module.css";

/** Section heading in drawing-sheet style: index number + title + rule. */
export function SectionTitle({ index, title, id }: { index: string; title: string; id?: string }) {
  return (
    <h2 className={styles.title} id={id}>
      <span className={`mono ${styles.index}`}>{index}</span>
      <span>{title}</span>
    </h2>
  );
}
