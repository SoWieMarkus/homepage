import type { ChapterId, Localized } from "./types";

export interface StoryLink {
  label: string;
  href: string;
}

export interface Chapter {
  id: ChapterId;
  /** Marker on the progress rail. */
  year: string;
  title: Localized;
  text: Localized;
  links: StoryLink[];
}

// Drafted texts: Markus reviews and corrects them before launch.
export const chapters: Chapter[] = [
  {
    id: "android",
    year: "2021", // TODO(markus): year you started with Android
    title: { de: "Alles fing mit einem Handy an", en: "It started with a phone" },
    text: {
      de: "Meine ersten Zeilen Code waren Java für Android. Plötzlich konnte ich Dinge bauen, die auf meinem Handy liefen, und ich wollte alles nachprogrammieren: Fahrpläne, Ranglisten und am liebsten Spiellogik.",
      en: "My first lines of code were Java for Android. Suddenly I could build things that ran on my own phone, and I wanted to rebuild everything: timetables, leaderboards and, most of all, game logic.",
    },
    links: [
      { label: "Pushy Island", href: "https://github.com/SoWieMarkus/pushy-island-android" },
      { label: "DVB Fahrplan", href: "https://github.com/SoWieMarkus/dvb-fahrplan" },
      { label: "COTD Leaderboard", href: "https://github.com/SoWieMarkus/trackmania-cotd-app" },
    ],
  },
  {
    id: "thesis",
    year: "2023",
    title: { de: "Grüne Welle am Lenker", en: "A green wave on the handlebar" },
    text: {
      de: "PrioBike sagt Radfahrenden in Hamburg, wie schnell sie fahren sollten, um die nächste Ampel bei Grün zu erreichen. In meiner Diplomarbeit habe ich mit Face Landmarks und Gaze Estimation erkannt, wann sie dafür aufs Handy schauen und wie lange.",
      en: "PrioBike tells cyclists in Hamburg how fast to ride to reach the next light on green. In my diploma thesis I used face landmarks and gaze estimation to detect when they look at the phone for it, and for how long.",
    },
    links: [
      { label: "Diploma thesis", href: "https://github.com/SoWieMarkus/diploma-thesis" },
      { label: "Live Demo", href: "https://thesis.sowiemark.us" },
      { label: "PrioBike", href: "https://github.com/priobike" },
    ],
  },
  {
    id: "twins",
    year: "2024",
    title: { de: "Digitale Zwillinge", en: "Digital twins" },
    text: {
      de: "Bei else42, einer Ausgründung aus dem Fraunhofer-Umfeld, haben wir echte Anlagen in den Browser geholt: Windräder, Solarparks und Batteriespeicher als 3D-Zwillinge, an denen die Live-Daten der Anlage hängen. Seitdem ist Three.js mein Lieblingswerkzeug.",
      en: "At else42, a Fraunhofer spin-off, we brought real assets into the browser: wind turbines, solar parks and battery storage as 3D twins carrying the plant's live data. Three.js has been my favourite tool ever since.",
    },
    links: [],
  },
  {
    id: "cloud",
    year: "2025",
    title: { de: "Eine souveräne Cloud für Europa", en: "A sovereign cloud for Europe" },
    text: {
      de: "Bei SAP Cloud Infrastructure baue ich an einer Open-Source-Cloud, die Daten, Betrieb und Kontrolle in Europa hält. Cortex entscheidet, auf welchem Host eine VM landet: erst filtern, dann gewichten, dann platzieren. Mein Schwerpunkt ist Usage Reporting mit Prometheus und Perses.",
      en: "At SAP Cloud Infrastructure I help build an open-source cloud that keeps data, operations and control in Europe. Cortex decides which host a VM lands on: filter, weigh, place. My focus is usage reporting with Prometheus and Perses.",
    },
    links: [
      { label: "Cortex", href: "https://github.com/cobaltcore-dev/cortex" },
      { label: "Perses", href: "https://github.com/perses/perses" },
    ],
  },
];
