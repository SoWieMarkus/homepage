import type { Skill, SkillCategory } from "./types";

const s = (name: string, icon: string, category: SkillCategory): Skill => ({
  name,
  icon: `/icons/${icon}.svg`,
  category,
});

export const skills = {
  java: s("Java", "java", "language"),
  typescript: s("TypeScript", "typescript", "language"),
  javascript: s("JavaScript", "javascript", "language"),
  go: s("Go", "go", "language"),
  python: s("Python", "python", "language"),
  dart: s("Dart", "dart", "language"),
  php: s("PHP", "php", "language"),
  c: s("C", "c", "language"),
  cpp: s("C++", "cpp", "language"),

  threejs: s("Three.js", "threejs", "frontend"),
  react: s("React", "react", "frontend"),
  angular: s("Angular", "angular", "frontend"),
  d3: s("D3.js", "d3js", "frontend"),
  electron: s("Electron", "electron", "frontend"),
  html: s("HTML", "html", "frontend"),
  css: s("CSS", "css", "frontend"),
  sass: s("Sass", "sass", "frontend"),

  "android-studio": s("Android", "android-studio", "mobile"),
  flutter: s("Flutter", "flutter", "mobile"),

  nodejs: s("Node.js", "nodejs", "backend"),
  express: s("Express", "express", "backend"),
  prisma: s("Prisma", "prisma", "backend"),
  spring: s("Spring", "spring", "backend"),
  firebase: s("Firebase", "firebase", "backend"),
  pytorch: s("PyTorch", "pytorch", "data"),
  tensorflow: s("TensorFlow", "tensorflow", "data"),
  postgresql: s("PostgreSQL", "postgresql", "data"),
  mysql: s("MySQL", "mysql", "data"),
  sqlite: s("SQLite", "sqlite", "data"),
  mongodb: s("MongoDB", "mongodb", "data"),

  kubernetes: s("Kubernetes", "kubernetes", "infra"),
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

export const categoryOrder: SkillCategory[] = [
  "language",
  "frontend",
  "backend",
  "data",
  "infra",
  "mobile",
  "testing",
];
