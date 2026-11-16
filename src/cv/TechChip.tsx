import { isSkillId, skills } from "../content/skills";
import styles from "./TechChip.module.css";

interface Props {
  id: string;
  active?: boolean;
  count?: number;
  onSelect?: (id: string) => void;
}

export function TechChip({ id, active = false, count, onSelect }: Props) {
  if (!isSkillId(id)) return null;
  const skill = skills[id];
  const content = (
    <>
      <img src={skill.icon} alt="" width={14} height={14} loading="lazy" />
      <span>{skill.name}</span>
      {count !== undefined && <span className={styles.count}>{count}</span>}
    </>
  );

  if (!onSelect) return <span className={`mono ${styles.chip}`}>{content}</span>;

  return (
    <button
      type="button"
      className={`mono ${styles.chip} ${styles.button} ${active ? styles.active : ""}`}
      aria-pressed={active}
      onClick={() => onSelect(id)}
    >
      {content}
    </button>
  );
}
