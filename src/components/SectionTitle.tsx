import styles from "./SectionTitle.module.css";

export function SectionTitle({ title, id }: { title: string; id: string }) {
  return (
    <h2 className={styles.title} id={id}>
      {title}
    </h2>
  );
}
