import type { EducationEntry, Localized, Project, WorkEntry } from "./types";

// Drafted texts: Markus reviews and corrects them before launch.

const dresden: Localized = { de: "Dresden", en: "Dresden, Germany" };
const berlin: Localized = { de: "Berlin", en: "Berlin, Germany" };

export const profile = {
  name: "Markus Wieland",
  picture: "/images/profile-picture.jpeg",
  role: {
    de: "Software Engineer bei SAP Cloud Infrastructure",
    en: "Software Engineer at SAP Cloud Infrastructure",
  } satisfies Localized,
  tagline: {
    de: "Ich baue Software, die man sehen kann, von Android-Apps über digitale Zwillinge bis zum Scheduling im Rechenzentrum.",
    en: "I build software you can see, from Android apps to digital twins to scheduling inside a data center.",
  } satisfies Localized,
  socials: {
    email: "markus.u.wieland@gmail.com",
    github: "https://github.com/SoWieMarkus",
    linkedin: "https://www.linkedin.com/in/sowiemarkus",
  },
};

export const work: WorkEntry[] = [
  {
    id: "sap",
    role: { de: "Software Engineer", en: "Software Engineer" },
    company: "SAP Cloud Infrastructure",
    location: berlin,
    start: "2025-05",
    skills: ["go", "kubernetes", "openstack", "docker", "postgresql"],
    description: {
      de: "Mitarbeit an der Referenzarchitektur für eine souveräne europäische Cloud. Im Team von Cortex, dem Scheduler, der anhand von Metriken und harten Bedingungen entscheidet, wo im Rechenzentrum VMs und Storage landen. Mein Schwerpunkt: Usage Reporting mit Prometheus-Metriken und Perses-Dashboards.",
      en: "Working on the reference architecture for a sovereign European cloud. Part of the team behind Cortex, the scheduler that decides where VMs and storage land in a data center based on metrics and hard constraints. My focus: usage reporting with Prometheus metrics and Perses dashboards.",
    },
  },
  {
    id: "else42",
    role: { de: "Software Engineer", en: "Software Engineer" },
    company: "else42 GmbH",
    location: dresden,
    start: "2024-01",
    end: "2025-04",
    skills: [
      "threejs",
      "angular",
      "react",
      "typescript",
      "nodejs",
      "prisma",
      "postgresql",
      "electron",
      "playwright",
    ],
    description: {
      de: "Digitale Zwillinge für Windparks, Solaranlagen und Batteriespeicher im Browser, gebaut mit Three.js. Dazu Backends, Datenmodelle und ein Electron-Tool für automatisierte Tests.",
      en: "Browser-based digital twins of wind farms, solar plants and battery storage, built with Three.js. Plus backends, data models and an Electron tool for automated testing.",
    },
  },
  {
    id: "tud",
    role: { de: "Studentische Hilfskraft", en: "Student Assistant" },
    company: "TU Dresden · PrioBike",
    location: dresden,
    start: "2022-11",
    end: "2023-09",
    skills: ["flutter", "dart", "python", "docker"],
    description: {
      de: "Entwicklung an der PrioBike-App, die Radfahrenden in Hamburg Ampelphasen und Geschwindigkeitsempfehlungen anzeigt.",
      en: "Worked on the PrioBike app, which shows cyclists in Hamburg upcoming traffic light phases and speed recommendations.",
    },
  },
  {
    id: "else42-student",
    role: { de: "Werkstudent", en: "Working Student" },
    company: "else42 GmbH",
    location: dresden,
    start: "2021-04",
    end: "2023-12",
    skills: ["angular", "typescript", "nodejs", "threejs", "d3", "php"],
    description: {
      de: "Von Anfang an dabei, als sich die Firma aus dem Fraunhofer-Umfeld ausgegründet hat. Web-Visualisierungen für Messdaten mit D3.js und erste 3D-Ansichten mit Three.js.",
      en: "Joined as the company spun off from Fraunhofer. Web visualizations for measurement data with D3.js and first 3D views with Three.js.",
    },
  },
  {
    id: "ipms",
    role: { de: "Studentische Hilfskraft", en: "Student Assistant" },
    company: "Fraunhofer IPMS",
    location: dresden,
    start: "2019-08",
    end: "2021-03",
    skills: ["java", "php", "selenium", "mysql"],
    description: {
      de: "Tools zur Erfassung und Visualisierung von Messdaten, dazu Testautomatisierung mit Selenium.",
      en: "Tools for collecting and visualizing measurement data, plus test automation with Selenium.",
    },
  },
];

export const education: EducationEntry[] = [
  {
    id: "tud",
    degree: { de: "Diplom Informatik", en: "Diploma in Computer Science" },
    institution: { de: "Technische Universität Dresden", en: "TU Dresden" },
    location: dresden,
    start: "2018-10",
    end: "2023-12",
    details: [
      {
        label: { de: "Diplomarbeit", en: "Thesis" },
        value: {
          de: "Erkennung der Blickrichtung von Radfahrenden auf ein Smartphone am Lenker mit Face-Landmark- und Gaze-Estimation-Modellen",
          en: "Detecting whether cyclists look at a handlebar-mounted smartphone using face landmark and gaze estimation models",
        },
      },
    ],
  },
  {
    id: "school",
    degree: { de: "Abitur", en: "Abitur (A-levels)" },
    institution: { de: "Gymnasium", en: "Secondary school" },
    location: dresden,
    start: "2010-08",
    end: "2018-06",
    details: [],
  },
];

export const projects: Project[] = [
  {
    id: "cortex",
    title: "Cortex",
    kind: { de: "Open Source · SAP", en: "Open source · SAP" },
    start: "2025-05",
    thumbnail: "/images/cortex.png",
    repository: "https://github.com/cobaltcore-dev/cortex",
    url: "https://apeirora.eu/",
    skills: ["go", "kubernetes", "openstack", "postgresql", "docker"],
    chapter: "cloud",
    description: {
      de: "Scheduler für die souveräne Cloud: platziert VMs und Storage anhand von Live-Metriken, harten Bedingungen und Reservierungen.",
      en: "Scheduler for the sovereign cloud: places VMs and storage based on live metrics, hard constraints and reservations.",
    },
  },
  {
    id: "batteryvision3d",
    title: "BatteryVision3D",
    kind: { de: "Kundenprojekt", en: "Client project" },
    start: "2025-03",
    end: "2025-04",
    thumbnail: "/images/batteryvision3d.jpeg",
    url: "https://www.linkedin.com/posts/else42-gmbh_accure-datavisualization-batteryanalytics-activity-7328739288773193728-L9yQ",
    skills: ["threejs", "react", "typescript"],
    chapter: "twins",
    description: {
      de: "3D-Zwilling eines Batteriespeichers, der Zustandsdaten einzelner Module direkt am Modell zeigt.",
      en: "3D twin of a battery storage system that shows the state of individual modules right on the model.",
    },
  },
  {
    id: "windsight3d",
    title: "WindSight3D",
    kind: { de: "Kundenprojekt", en: "Client project" },
    start: "2023-10",
    end: "2024-12",
    thumbnail: "/images/windsight3d.jpg",
    url: "https://www.linkedin.com/posts/iqony-solutions_windpark-effizienz-transparenz-activity-7244620396954550272-hlL1",
    skills: ["threejs", "angular", "typescript", "postgresql", "nodejs", "express"],
    chapter: "twins",
    description: {
      de: "Digitaler Zwilling ganzer Windparks: Turbinen, Gelände und Betriebsdaten in einer 3D-Ansicht im Browser.",
      en: "Digital twin of entire wind farms: turbines, terrain and operating data in one 3D view in the browser.",
    },
  },
  {
    id: "testweasel",
    title: "TestWeasel",
    kind: { de: "Internes Tool", en: "Internal tool" },
    start: "2024-11",
    end: "2025-04",
    thumbnail: "/images/testweasel.png",
    skills: ["electron", "angular", "typescript", "nodejs"],
    description: {
      de: "Desktop-App, mit der man Testfälle für Weboberflächen aufnimmt, verwaltet und automatisiert abspielt.",
      en: "Desktop app for recording, managing and replaying test cases for web interfaces.",
    },
  },
  {
    id: "wheelgpt",
    title: "WheelGPT",
    kind: { de: "Side Project", en: "Side project" },
    start: "2023-08",
    thumbnail: "/images/wheelgpt.jpeg",
    repository: "https://github.com/SoWieMarkus/wheelgpt",
    url: "https://wheelgpt.dev",
    skills: ["typescript", "nodejs", "express", "prisma", "sqlite", "angular"],
    description: {
      de: "Twitch-Bot für Trackmania-Streams mit Web-Dashboard für Streamer.",
      en: "Twitch bot for Trackmania streams with a web dashboard for streamers.",
    },
  },
  {
    id: "schmubble",
    title: "Schmubble",
    kind: { de: "Side Project", en: "Side project" },
    start: "2024-01",
    thumbnail: "/default.jpg",
    skills: ["typescript"],
    draft: true, // TODO(markus): repo link, dates and stack
    description: {
      de: "Ein Scrabble-Klon für den Browser.",
      en: "A Scrabble clone for the browser.",
    },
  },
  {
    id: "thesis",
    title: "Diploma Thesis",
    kind: { de: "Diplomarbeit · TU Dresden", en: "Diploma thesis · TU Dresden" },
    start: "2023-06",
    end: "2023-12",
    thumbnail: "/icons/tud.svg",
    repository: "https://github.com/SoWieMarkus/diploma-thesis",
    skills: ["python", "pytorch", "tensorflow", "threejs", "angular", "typescript"],
    chapter: "thesis",
    description: {
      de: "Schaut die Person aufs Handy am Lenker? Face Landmarks und Gaze Estimation, ausgewertet in einer 3D-Szene.",
      en: "Is the rider looking at the phone on the handlebar? Face landmarks and gaze estimation, evaluated in a 3D scene.",
    },
  },
  {
    id: "priobike",
    title: "PrioBike",
    kind: { de: "Forschungsprojekt · TU Dresden", en: "Research project · TU Dresden" },
    start: "2022-04",
    end: "2023-11",
    thumbnail: "/images/priobike.png",
    repository: "https://github.com/priobike",
    url: "https://verkehrslage.vkw.tu-dresden.de/de/forschung-1/projekt-priobike-hh-nachhaltigkeit-und-digitalisierung-des-radverkehrs",
    skills: ["flutter", "dart", "python", "docker"],
    chapter: "thesis",
    description: {
      de: "App für den Radverkehr in Hamburg: Ampelprognosen und Geschwindigkeitsempfehlungen für die grüne Welle.",
      en: "App for cycling in Hamburg: traffic light predictions and speed advice to catch the green wave.",
    },
  },
  {
    id: "pushy-island",
    title: "Pushy Island",
    kind: { de: "Android-Spiel", en: "Android game" },
    start: "2022-01",
    thumbnail: "/images/pushy-island.png",
    repository: "https://github.com/SoWieMarkus/pushy-island-android",
    skills: ["android-studio", "java"],
    chapter: "android",
    description: {
      de: "Puzzle-Spiel, bei dem man Blöcke über eine Insel schiebt. Spiellogik komplett selbst gebaut.",
      en: "Puzzle game about pushing blocks across an island. Game logic built from scratch.",
    },
  },
  {
    id: "cotd",
    title: "COTD Leaderboard",
    kind: { de: "Android-App", en: "Android app" },
    start: "2021-04",
    end: "2024-09",
    thumbnail: "/images/cotd.png",
    repository: "https://github.com/SoWieMarkus/trackmania-cotd-app",
    skills: ["android-studio", "java"],
    chapter: "android",
    description: {
      de: "Ergebnisse und Ranglisten des täglichen Trackmania „Cup of the Day“ auf dem Handy.",
      en: "Results and leaderboards of Trackmania's daily Cup of the Day on your phone.",
    },
  },
  {
    id: "dvb",
    title: "DVB Fahrplan",
    kind: { de: "Android-App · Play Store", en: "Android app · Play Store" },
    start: "2021-02",
    thumbnail: "/images/dvb.png",
    repository: "https://github.com/SoWieMarkus/dvb-fahrplan",
    url: "https://play.google.com/store/apps/details?id=markus.wieland.dvbfahrplan",
    skills: ["android-studio", "java"],
    chapter: "android",
    description: {
      de: "Abfahrtsmonitor für Busse und Bahnen in Dresden.",
      en: "Departure board for buses and trams in Dresden.",
    },
  },
];

export const visibleProjects = projects.filter((p) => !p.draft || import.meta.env.DEV);
