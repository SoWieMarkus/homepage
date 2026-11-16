import { categoryOrder, isSkillId, skills, type SkillId } from "../content/skills";
import type { Project, SkillCategory } from "../content/types";

export interface StackGroup {
  category: SkillCategory;
  items: { id: SkillId; count: number }[];
}

/** Skills used by at least one project, grouped by category, most used first. */
export function groupStack(projects: Project[]): StackGroup[] {
  const counts = new Map<SkillId, number>();
  for (const project of projects) {
    for (const id of project.skills) {
      if (isSkillId(id)) counts.set(id, (counts.get(id) ?? 0) + 1);
    }
  }
  return categoryOrder
    .map((category) => ({
      category,
      items: [...counts]
        .filter(([id]) => skills[id].category === category)
        .map(([id, count]) => ({ id, count }))
        .toSorted((a, b) => b.count - a.count || skills[a.id].name.localeCompare(skills[b.id].name)),
    }))
    .filter((group) => group.items.length > 0);
}
