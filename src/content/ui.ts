import type { Localized } from "./types";

export const ui = {
  skipToCv: { de: "Direkt zum Lebenslauf", en: "Skip to CV" },
  scrollHint: { de: "Scrollen", en: "Scroll" },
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
  imprint: { de: "Impressum", en: "Imprint" },
  imprintLegal: { de: "Angaben gemäß § 5 DDG", en: "Information according to § 5 DDG" },
  imprintMissing: {
    de: "Das Impressum ist gerade nicht verfügbar.",
    en: "The imprint is not available right now.",
  },
  contact: { de: "Kontakt", en: "Contact" },
  loading: { de: "Lädt …", en: "Loading …" },
} satisfies Record<string, Localized | Record<string, Localized>>;
