import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { byRecency, formatMonth, formatRange } from "./dates";
import { education, profile, projects, work } from "./cv";
import { isSkillId, skills } from "./skills";
import { groupStack } from "../cv/stack";

const publicDir = join(import.meta.dirname, "../../public");
const asset = (path: string) => existsSync(join(publicDir, path));
const month = /^\d{4}-\d{2}$/;

describe("content", () => {
  it("references only known skills", () => {
    const used = [...projects, ...work].flatMap((entry) => entry.skills);
    expect(used.filter((id) => !isSkillId(id))).toEqual([]);
  });

  it("references existing assets", () => {
    const paths = [
      profile.picture,
      ...projects.map((p) => p.thumbnail),
      ...Object.values(skills).map((s) => s.icon),
    ];
    expect(paths.filter((p) => !asset(p))).toEqual([]);
  });

  it("uses YYYY-MM dates with start before end", () => {
    const invalid = [...projects, ...work, ...education]
      .filter((e) => !month.test(e.start) || (e.end !== undefined && (!month.test(e.end) || e.end < e.start)))
      .map((e) => e.id);
    expect(invalid).toEqual([]);
  });

  it("has unique ids", () => {
    const ids = projects.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("dates", () => {
  it("formats months and open ranges", () => {
    expect(formatMonth("2025-05")).toBe("05/2025");
    expect(formatRange("2025-05", undefined, "de")).toBe("05/2025 – heute");
    expect(formatRange("2021-04", "2023-12", "en")).toBe("04/2021 – 12/2023");
  });

  it("sorts ongoing entries first, then by end date", () => {
    const sorted = [
      { id: "old", start: "2019-01", end: "2020-01" },
      { id: "now", start: "2025-05" },
      { id: "mid", start: "2021-01", end: "2023-12" },
    ].toSorted(byRecency);
    expect(sorted.map((e) => e.id)).toEqual(["now", "mid", "old"]);
  });
});

describe("groupStack", () => {
  it("counts skill usage per category", () => {
    const groups = groupStack(projects);
    for (const group of groups) {
      expect(group.items.length).toBeGreaterThan(0);
      const counts = group.items.map((i) => i.count);
      expect(counts).toEqual(counts.toSorted((a, b) => b - a));
      expect(group.items.every((i) => skills[i.id].category === group.category)).toBe(true);
    }
    const java = groups.flatMap((g) => g.items).find((i) => i.id === "java");
    expect(java?.count).toBe(projects.filter((p) => p.skills.includes("java")).length);
  });
});
