import type { ChapterId, Localized } from "./types";

export interface StoryLink {
  label: string;
  href: string;
}

export interface Chapter {
  id: ChapterId;
  /** Marker on the progress rail. */
  year: string;
  /** Short label above the title; chapters without one show their number. */
  kicker?: Localized;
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
    kicker: { de: "Studium · Diplomarbeit", en: "University · Diploma thesis" },
    title: { de: "Grüne Welle am Lenker", en: "A green wave on the handlebar" },
    text: {
      de: "Jede Fahrt mit dem Rad statt mit dem Auto spart CO₂, aber nur, wenn Radfahren sicher ist und Spaß macht. Während meines Studiums war ich an der TU Dresden Teil des PrioBike-Teams. Die App sagt Radfahrenden in Hamburg, wie schnell sie fahren sollten, um die nächste Ampel bei Grün zu erreichen. Damit die App dabei nicht selbst ablenkt, misst meine Diplomarbeit in Testfahrten per Face Landmarks und Gaze Estimation, wann und wie lange Fahrende aufs Handy schauen.",
      en: "Every trip by bike instead of by car saves CO₂, but only if cycling feels safe and fun. During my studies I was part of the PrioBike team at TU Dresden. The app tells cyclists in Hamburg how fast to ride to reach the next light on green. So the app itself doesn't become a distraction, my diploma thesis uses face landmarks and gaze estimation during test rides to measure when and for how long riders look at the phone.",
    },
    links: [
      { label: "GitHub", href: "https://github.com/SoWieMarkus/diploma-thesis" },
      { label: "Live Demo", href: "https://thesis.sowiemark.us" },
      { label: "PrioBike", href: "https://github.com/priobike" },
    ],
  },
  {
    id: "twins",
    year: "2024",
    kicker: { de: "Fraunhofer · else42", en: "Fraunhofer · else42" },
    title: { de: "Digitale Zwillinge", en: "Digital twins" },
    text: {
      de: "Neben dem Studium habe ich am Fraunhofer IPMS Messdaten verarbeitet und visualisiert. Aus diesem Umfeld ist die Firma else42 entstanden, bei der ich nach dem Studium als Fullstack-Entwickler geholfen habe, digitale Zwillinge für erneuerbare Energien zu bauen, wie z. B. Windräder, Solarparks und Batteriespeicher als 3D-Modelle im Browser.",
      en: "Alongside my studies I processed and visualized measurement data at Fraunhofer IPMS. That environment gave rise to the company else42, where after graduating I helped build digital twins for renewable energy as a full-stack developer, such as wind turbines, solar parks and battery storage as 3D models in the browser.",
    },
    links: [],
  },
  {
    id: "cloud",
    year: "2025",
    kicker: {
      de: "SAP · ApeiroRA · NeoNephos Foundation",
      en: "SAP · ApeiroRA · NeoNephos Foundation",
    },
    title: { de: "Eine souveräne Cloud für Europa", en: "A sovereign cloud for Europe" },
    text: {
      de: "Bei SAP baue ich an einer souveränen Open-Source-Cloud, für die SAP-Rechenzentren genauso wie für Kunden mit eigenen Rechenzentren. Ich arbeite am Scheduling-Service Cortex, der VMs auf Hosts verteilt und auch Failover und Reservierungen für Kunden übernimmt. Gebaut wird cloud native: Ich schreibe Kubernetes-Operatoren und trage zu Open-Source-Projekten wie Perses bei. Mein Schwerpunkt ist Usage Reporting und Prognose mit Prometheus und Perses. Dafür wurde ich mit dem SAP GCO Stride Award ausgezeichnet.",
      en: "At SAP I build a sovereign open-source cloud, for SAP's data centres as well as for customers with their own. I work on Cortex, the scheduling service that places VMs on hosts and also handles failover and reservations for customers. Everything is cloud native: I write Kubernetes operators and contribute to open-source projects like Perses. My focus is usage reporting and forecasting with Prometheus and Perses, which earned me the SAP GCO Stride Award.",
    },
    links: [
      { label: "Cortex", href: "https://github.com/cobaltcore-dev/cortex" },
      { label: "Perses", href: "https://github.com/perses/perses" },
    ],
  },
];
