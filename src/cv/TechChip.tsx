import { isSkillId, skills } from "../content/skills";
import type { Skill } from "../content/types";
import styles from "./TechChip.module.css";

/** A technology: its logo and name. */
export function TechChip({ id }: { id: string }) {
  if (!isSkillId(id)) return null;
  const skill: Skill = skills[id];
  return (
    <span className={styles.chip}>
      <img
        src={skill.icon}
        alt=""
        width={16}
        height={16}
        loading="lazy"
        className={skill.darkIcon ? styles.dark : undefined}
      />
      {skill.name}
    </span>
  );
}
