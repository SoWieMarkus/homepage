import type { Skill, SkillCategory } from "./types";

const s = (name: string, icon: string, category: SkillCategory): Skill => ({
  name,
  icon: `/icons/${icon}.svg`,
  category,
});

/** A mark that is black or nearly black, drawn white on the dark page. */
const dark = (skill: Skill): Skill => ({ ...skill, darkIcon: true });

export const skills = {
  java: s("Java", "java", "language"),
  typescript: s("TypeScript", "typescript", "language"),
  javascript: s("JavaScript", "javascript", "language"),
  go: s("Go", "go", "language"),
  kotlin: s("Kotlin", "kotlin", "language"),
  python: s("Python", "python", "language"),
  dart: s("Dart", "dart", "language"),
  php: s("PHP", "php", "language"),
  c: s("C", "c", "language"),
  cpp: s("C++", "cpp", "language"),

  threejs: dark(s("Three.js", "threejs", "frontend")),
  react: s("React", "react", "frontend"),
  angular: dark(s("Angular", "angular", "frontend")),
  d3: s("D3.js", "d3js", "frontend"),
  electron: s("Electron", "electron", "frontend"),
  html: s("HTML", "html", "frontend"),
  css: s("CSS", "css", "frontend"),
  sass: s("Sass", "sass", "frontend"),

  "android-studio": s("Android", "android-studio", "mobile"),
  flutter: s("Flutter", "flutter", "mobile"),

  nodejs: s("Node.js", "nodejs", "backend"),
  express: dark(s("Express", "express", "backend")),
  spring: s("Spring", "spring", "backend"),
  firebase: s("Firebase", "firebase", "backend"),
  pytorch: s("PyTorch", "pytorch", "data"),
  tensorflow: s("TensorFlow", "tensorflow", "data"),
  postgresql: s("PostgreSQL", "postgresql", "data"),
  mysql: s("MySQL", "mysql", "data"),
  sqlite: s("SQLite", "sqlite", "data"),
  mongodb: s("MongoDB", "mongodb", "data"),

  kubernetes: s("Kubernetes", "kubernetes", "infra"),
  helm: dark(s("Helm", "helm", "infra")),
  openstack: s("OpenStack", "openstack", "infra"),
  docker: s("Docker", "docker", "infra"),
  nginx: s("Nginx", "nginx", "infra"),
  git: s("Git", "git", "infra"),
  npm: s("npm", "npm", "infra"),

  playwright: s("Playwright", "playwright", "testing"),
  selenium: s("Selenium", "selenium", "testing"),
} satisfies Record<string, Skill>;

export type SkillId = keyof typeof skills;

export const isSkillId = (id: string): id is SkillId => id in skills;
