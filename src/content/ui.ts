import type { Localized } from "./types";

export const ui = {
  cv: { de: "Lebenslauf", en: "CV" },
  tryPhone: { de: "Tipp aufs Handy und probier meine Apps aus", en: "Tap the phone and try my apps" },
  fullCv: { de: "Ganzen Lebenslauf ansehen", en: "View full CV" },
  close: { de: "Schließen", en: "Close" },
  switchLang: { de: "Switch to English", en: "Auf Deutsch wechseln" },
  work: { de: "Berufserfahrung", en: "Work experience" },
  education: { de: "Ausbildung", en: "Education" },
  projects: { de: "Projekte", en: "Projects" },
  stack: { de: "Technologien", en: "Technologies" },
  code: { de: "Code", en: "Code" },
  website: { de: "Website", en: "Website" },
  showAll: { de: "Alle Projekte anzeigen", en: "Show all projects" },
  showLess: { de: "Weniger anzeigen", en: "Show less" },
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
