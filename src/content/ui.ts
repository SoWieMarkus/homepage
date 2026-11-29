import type { Localized } from "./types";

export const ui = {
  skipToCv: { de: "Direkt zum Lebenslauf", en: "Skip to CV" },
  scrollHint: { de: "Scrollen", en: "Scroll" },
  tapPhone: { de: "Tipp aufs Handy", en: "Tap the phone" },
  tryPhone: { de: "Tipp aufs Handy und probier meine Apps aus", en: "Tap the phone and try my apps" },
  cvOverlayTitle: { de: "Lebenslauf in Kürze", en: "CV at a glance" },
  fullCv: { de: "Ganzer Lebenslauf", en: "Full CV" },
  close: { de: "Schließen", en: "Close" },
  switchLang: { de: "Switch to English", en: "Auf Deutsch wechseln" },
  experience: { de: "Werdegang", en: "Experience" },
  work: { de: "Beruf", en: "Work" },
  education: { de: "Ausbildung", en: "Education" },
  projects: { de: "Projekte", en: "Projects" },
  stack: { de: "Technologien", en: "Technologies" },
  today: { de: "heute", en: "today" },
  code: { de: "Code", en: "Code" },
  visit: { de: "Ansehen", en: "Visit" },
  screenshot: { de: "Screenshot", en: "Screenshot" },
} satisfies Record<string, Localized | Record<string, Localized>>;
