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
  /** Scroll length of the chapter, relative to a standard section (1). */
  scroll: number;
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
    scroll: 1,
    links: [
      { label: "Pushy Island", href: "https://github.com/SoWieMarkus/pushy-island-android" },
      { label: "DVB Fahrplan", href: "https://github.com/SoWieMarkus/dvb-fahrplan" },
      { label: "COTD Leaderboard", href: "https://github.com/SoWieMarkus/trackmania-cotd-app" },
    ],
  },
  {
    id: "thesis",
    year: "2023",
    title: { de: "Schaut sie aufs Handy?", en: "Is she looking at the phone?" },
    text: {
      de: "Im Projekt PrioBike bekommen Radfahrende in Hamburg Ampelprognosen aufs Handy am Lenker. In meiner Diplomarbeit habe ich mit Face Landmarks und Gaze Estimation untersucht, ob und wann sie dabei wirklich aufs Display schauen.",
      en: "In the PrioBike project, cyclists in Hamburg get traffic light predictions on a phone mounted to the handlebar. In my diploma thesis I used face landmarks and gaze estimation to find out whether, and when, they actually look at the screen.",
    },
    scroll: 2,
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
      de: "Bei else42, einer Ausgründung aus dem Fraunhofer-Umfeld, haben wir echte Anlagen in den Browser geholt: Windparks, Solaranlagen und Batteriespeicher als 3D-Zwillinge mit Live-Daten. Seitdem ist Three.js mein Lieblingswerkzeug.",
      en: "At else42, a Fraunhofer spin-off, we brought real assets into the browser: wind farms, solar plants and battery storage as 3D twins with live data. Three.js has been my favourite tool ever since.",
    },
    scroll: 2.2,
    links: [],
  },
  {
    id: "cloud",
    year: "2025",
    title: { de: "Eine souveräne Cloud für Europa", en: "A sovereign cloud for Europe" },
    text: {
      de: "Bei SAP Cloud Infrastructure baue ich an einer Open-Source-Cloud, die Daten, Betrieb und Kontrolle in Europa hält. Im Team von Cortex entscheiden wir, wo im Rechenzentrum eine VM landet. Ich kümmere mich um Usage Reporting mit Prometheus und Perses.",
      en: "At SAP Cloud Infrastructure I help build an open-source cloud that keeps data, operations and control in Europe. In the Cortex team we decide where in the data center a VM lands. I work on usage reporting with Prometheus and Perses.",
    },
    scroll: 2.4,
    links: [
      { label: "Cortex", href: "https://github.com/cobaltcore-dev/cortex" },
      { label: "Perses", href: "https://github.com/perses/perses" },
    ],
  },
];

/** Relative scroll length of each chapter, in order. */
export const chapterWeights = chapters.map((c) => c.scroll);
