import type { Localized } from "./types";

export const ui = {
  skipToCv: { de: "Direkt zum Lebenslauf", en: "Skip to CV" },
  scrollHint: { de: "Scrollen", en: "Scroll" },
  scrollSteps: { de: "Kapitelweise", en: "Step by step" },
  scrollFree: { de: "Frei", en: "Free" },
  scrollModeHint: {
    de: "Kapitelweise: ein Scroll führt zur nächsten Station. Shift halten wechselt kurz den Modus.",
    en: "Step by step: one scroll takes you to the next stop. Hold Shift to switch modes briefly.",
  },
  switchLang: { de: "Switch to English", en: "Auf Deutsch wechseln" },
  experience: { de: "Werdegang", en: "Experience" },
  work: { de: "Beruf", en: "Work" },
  education: { de: "Ausbildung", en: "Education" },
  projects: { de: "Projekte", en: "Projects" },
  stack: { de: "Technologien", en: "Technologies" },
  stackHint: {
    de: "Klick auf eine Technologie hebt die passenden Projekte hervor.",
    en: "Click a technology to highlight the projects that use it.",
  },
  clearFilter: { de: "Auswahl aufheben", en: "Clear selection" },
  today: { de: "heute", en: "today" },
  code: { de: "Code", en: "Code" },
  visit: { de: "Ansehen", en: "Visit" },
  contact: { de: "Kontakt", en: "Contact" },
  contactText: {
    de: "Lust auf ein Gespräch über Cloud, 3D im Browser oder ein Projekt? Schreib mir.",
    en: "Want to talk about cloud, 3D in the browser or a project? Get in touch.",
  },
  category: {
    language: { de: "Sprachen", en: "Languages" },
    frontend: { de: "Frontend & 3D", en: "Frontend & 3D" },
    backend: { de: "Backend", en: "Backend" },
    data: { de: "Daten & ML", en: "Data & ML" },
    infra: { de: "Infrastruktur", en: "Infrastructure" },
    mobile: { de: "Mobile", en: "Mobile" },
    testing: { de: "Testing", en: "Testing" },
  },
} satisfies Record<string, Localized | Record<string, Localized>>;
