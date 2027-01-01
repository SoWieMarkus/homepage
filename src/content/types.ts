export type Lang = "de" | "en";

/** A text in both site languages. */
export type Localized = Record<Lang, string>;

export type SkillCategory = "language" | "frontend" | "backend" | "mobile" | "data" | "infra" | "testing";

export interface Skill {
  name: string;
  icon: string;
  /** The mark is too dark for the page and is drawn white. */
  darkIcon?: boolean;
  category: SkillCategory;
}

/** Story chapters a project or job can belong to. */
export type ChapterId = "android" | "thesis" | "twins" | "cloud";

export interface Project {
  id: string;
  title: string;
  kind: Localized;
  description: Localized;
  start: string;
  end?: string;
  /** Small square icon next to the title. */
  thumbnail: string;
  /** Optional screenshots, shown as a small strip under the description. */
  screenshots?: string[];
  repository?: string;
  url?: string;
  skills: string[];
  chapter?: ChapterId;
  /** Unfinished entry: shown in dev builds only. */
  draft?: boolean;
}

export interface WorkEntry {
  id: string;
  role: Localized;
  company: string;
  /** Left out where the name already says it. */
  location?: Localized;
  start: string;
  end?: string;
  description: Localized;
  skills: string[];
}

export interface EducationEntry {
  id: string;
  degree: Localized;
  institution: Localized;
  /** Left out where the name already says it. */
  location?: Localized;
  start: string;
  end: string;
  /** `href` links the detail to its code (a thesis, a paper). */
  details: { label: Localized; value: Localized; href?: string }[];
}
