import type { SkillId } from "./skills";
import type { EducationEntry, Localized, Project, WorkEntry } from "./types";

// Drafted texts: Markus reviews and corrects them before launch.

const dresden: Localized = { de: "Dresden", en: "Dresden, Germany" };
const berlin: Localized = { de: "Berlin", en: "Berlin, Germany" };

export const profile = {
  name: "Markus Wieland",
  picture: "/images/profile-picture.jpeg",
  role: "Cloud Native Developer @ SAP Cloud Infrastructure",
  tagline: {
    de: "Ich habe mir das Programmieren zunächst selbst beigebracht und mit Java eigene Android-Apps entwickelt. Seitdem habe ich nahezu alle Bereiche der Softwareentwicklung erkundet – von digitalen Zwillingen bis hin zu Services für Cloud-Infrastrukturen.",
    en: "I taught myself programming through Java and Android development. Since then, I've worked across a wide range of technologies and domains, from digital twins to cloud infrastructure.",
  } satisfies Localized,
  /** The handful of skills shown on the opening screen. */
  skills: [
    "kubernetes",
    "go",
    "kotlin",
    "android-studio",
    "react",
    "java",
    "python",
    "openstack",
    "typescript",
  ] satisfies SkillId[],
  socials: {
    email: "markus.u.wieland@gmail.com",
    github: "https://github.com/SoWieMarkus",
    linkedin: "https://www.linkedin.com/in/sowiemarkus",
  },
};

export const work: WorkEntry[] = [
  {
    id: "sap",
    role: { de: "Cloud Native Developer", en: "Cloud Native Developer" },
    company: "SAP Cloud Infrastructure",
    location: berlin,
    start: "2025-05",
    skills: ["go", "kubernetes", "helm", "openstack", "docker", "postgresql"],
    description: {
      de: "Entwicklung an Cortex, einem Scheduling-Service für eine souveräne europäische Open-Source-Cloud (EU-Projekt), der entscheidet, wo VMs im Rechenzentrum landen, umgesetzt mit Kubernetes-Operatoren. Dazu eine Lösung, die die aktuelle Auslastung der Rechenzentren sichtbar macht und prognostiziert, wie sie sich entwickeln wird, als Grundlage für die Kapazitätsplanung. Die Dashboards dafür laufen im Open-Source-Tool Perses, zu dem ich auch beitrage.",
      en: "Working on Cortex, a scheduling service for a sovereign European open-source cloud (an EU project) that decides where VMs land in the data center, built with Kubernetes operators. Plus a solution that shows how busy the data centers are and forecasts how their utilization will develop, as a basis for capacity planning. Its dashboards run in the open-source tool Perses, which I also contribute to.",
    },
  },
  {
    id: "else42",
    role: { de: "Software Engineer", en: "Software Engineer" },
    company: "else42 GmbH",
    location: dresden,
    start: "2024-01",
    end: "2025-04",
    skills: ["threejs", "angular", "react", "typescript", "nodejs", "postgresql", "electron", "playwright"],
    description: {
      de: "Als Lead maßgeblich an Planung und Umsetzung digitaler Zwillinge für Wind- und Solarparks und Batteriespeicher beteiligt, vom Backend bis zur 3D-Ansicht mit Three.js. Daneben ein Electron-Tool für automatisierte Tests.",
      en: "As lead, played a key part in planning and building digital twins of wind and solar parks and battery storage, from the backend to the 3D view in Three.js. On the side, an Electron tool for automated testing.",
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
      de: "Mitentwicklung der PrioBike-App für Radfahrende in Hamburg. Dabei habe ich unter anderem die Unfallschwerpunkte für die Karte berechnet, wobei mir der Geoinformatik-Teil meines Studiums zugutekam.",
      en: "Helped develop the PrioBike app for cyclists in Hamburg. Among other things I computed the accident hotspots shown on its map, drawing on the geoinformatics part of my degree.",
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
      de: "Visualisierungen für Messdaten jeglicher Art im Browser, mit D3.js und später Three.js. else42 ist aus dem Fraunhofer-Umfeld entstanden.",
      en: "Browser visualizations for all kinds of measurement data, with D3.js and later Three.js. else42 grew out of the Fraunhofer environment.",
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
      de: "Interne Tools zur Messdatenverarbeitung getestet, dokumentiert und erweitert.",
      en: "Tested, documented and extended internal tools for processing measurement data.",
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
        label: { de: "Vertiefungen", en: "Specializations" },
        value: {
          de: "Computergrafik, Systemarchitektur, Softwareentwicklung",
          en: "Computer Graphics, Systems Architecture, Software Engineering",
        },
      },
      {
        label: { de: "Nebenfach", en: "Minor" },
        value: { de: "Geoinformatik", en: "Geoinformatics" },
      },
      {
        label: { de: "Diplomarbeit", en: "Thesis" },
        value: {
          de: "Erkennung der Blickrichtung von Radfahrenden auf ein Smartphone am Lenker mit Face-Landmark- und Gaze-Estimation-Modellen",
          en: "Detecting whether cyclists look at a handlebar-mounted smartphone using face landmark and gaze estimation models",
        },
        href: "https://github.com/SoWieMarkus/diploma-thesis",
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
    details: [
      {
        label: { de: "Facharbeit", en: "Research paper" },
        value: {
          de: "Annäherungsversuche an die Kreiszahl Pi",
          en: "Approximating the number Pi",
        },
        href: "https://github.com/SoWieMarkus/facharbeit-gymnasium",
      },
    ],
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
    skills: ["go", "kubernetes", "helm", "openstack", "postgresql", "docker"],
    chapter: "cloud",
    description: {
      de: "Scheduler für Cloud-Infrastruktur. Er entscheidet anhand des aktuellen Zustands im Rechenzentrum, wo VMs und Reservierungen landen. Open Source, Teil von CobaltCore und der Apeiro Reference Architecture.",
      en: "A scheduler for cloud infrastructure. It decides where VMs and reservations land, based on the current state of the data center. Open source, part of CobaltCore and the Apeiro Reference Architecture.",
    },
  },
  {
    id: "narfy-market",
    title: "narfy.market",
    kind: { de: "Side Project", en: "Side project" },
    start: "2026-11",
    thumbnail: "/images/narfy-market.png",
    screenshots: ["/images/screenshots/narfy-market-markets.webp"],
    repository: "https://github.com/narfsquad/narfy-market",
    skills: ["go", "react", "typescript", "threejs", "sqlite", "docker"],
    description: {
      de: "Ein Prognosemarkt für die Narfsquad, einen Gaming-Verein. Nach dem Login über Discord wettet man mit der Spielwährung Copium auf alles Mögliche: Ja/Nein-Fragen, Multiple Choice oder Schätzfragen, bei denen mehr bekommt, wer näher dran liegt.",
      en: "A prediction market for the Narfsquad, a gaming club. Log in with Discord and bet Copium, a play-money currency, on just about anything: yes/no questions, multiple choice, or guess-the-number markets where closer guesses pay out more.",
    },
  },
  {
    id: "batteryvision3d",
    title: "BatteryVision3D",
    kind: { de: "Kundenprojekt", en: "Client project" },
    start: "2025-03",
    end: "2025-04",
    thumbnail: "/images/batteryvision3d.svg",
    screenshots: ["/images/batteryvision3d.jpeg"],
    url: "https://www.linkedin.com/posts/else42-gmbh_accure-datavisualization-batteryanalytics-activity-7328739288773193728-L9yQ",
    skills: ["threejs", "react", "typescript"],
    chapter: "twins",
    description: {
      de: "Ein Batteriespeicher als 3D-Modell im Browser. Die Messdaten jedes Moduls hängen direkt am Modell, so sieht man auf einen Blick, wo etwas nicht stimmt.",
      en: "A battery storage system as a 3D model in the browser. Each module's measurements sit right on the model, so you can see at a glance where something is off.",
    },
  },
  {
    id: "windsight3d",
    title: "WindSight3D",
    kind: { de: "Kundenprojekt", en: "Client project" },
    start: "2023-10",
    end: "2024-12",
    thumbnail: "/images/windsight3d.svg",
    url: "https://www.linkedin.com/posts/iqony-solutions_windpark-effizienz-transparenz-activity-7244620396954550272-hlL1",
    screenshots: ["/images/screenshots/windsight3d.gif"],
    skills: ["threejs", "angular", "typescript", "postgresql", "nodejs", "express"],
    chapter: "twins",
    description: {
      de: "Windparks als digitaler Zwilling: Turbinen, Gelände und Betriebsdaten in einer 3D-Ansicht im Browser. Ich war als Lead an Planung und Umsetzung beteiligt.",
      en: "Wind farms as a digital twin: turbines, terrain and operating data in one 3D view in the browser. I was involved in planning and building it as lead.",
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
    screenshots: ["/images/screenshots/wheelgpt-1.webp"],
    skills: ["go", "react", "typescript", "sqlite"],
    description: {
      de: "Ein Twitch-Bot für Trackmania, ursprünglich für den Streamer GranaDyy gebaut und heute bei rund 30 Streamern im Einsatz. Zuschauer raten die nächste Bestzeit, ein Openplanet-Plugin liefert die Spieldaten live, und jeder Kanal hat ein eigenes Leaderboard.",
      en: "A Twitch bot for Trackmania, originally built for the streamer GranaDyy and now used by around 30 streamers. Viewers guess the next personal best, an Openplanet plugin sends the game data live, and every channel gets its own leaderboard.",
    },
  },
  {
    id: "schmubble",
    title: "Schmubble",
    kind: { de: "Side Project", en: "Side project" },
    start: "2024-12",
    thumbnail: "/images/schmubble.svg",
    screenshots: [
      "/images/screenshots/schmubble-game.webp",
      "/images/screenshots/schmubble-levels.webp",
      "/images/screenshots/schmubble-daily.webp",
    ],
    skills: ["go", "kotlin", "react", "typescript", "threejs", "android-studio"],
    repository: "https://github.com/SoWieMarkus/schmubble",
    url: "https://schmubble.sowiemark.us",
    description: {
      de: "Ein Wortspiel für 2 bis 4 Leute, mit Freunden und Bots, asynchron im Browser und als Multiplatform-App für Android und iOS. Dazu Einzelspieler-Level, eine tägliche Challenge und freischaltbare Spielstein-Skins.",
      en: "A word game for 2 to 4 players, with friends and bots, played asynchronously in the browser and as a multiplatform app for Android and iOS. Plus single-player levels, a daily challenge and unlockable tile skins.",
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
    screenshots: ["/images/screenshots/thesis-viewer.webp", "/images/screenshots/thesis-labeling.webp"],
    skills: ["python", "pytorch", "react", "threejs", "typescript"],
    chapter: "thesis",
    description: {
      de: "Erkennt über die Frontkamera eines Smartphones am Lenker, wann Radfahrende aufs Display schauen, mit Face Landmarks, Kopfhaltung und Gaze Estimation. Dazu Viewer und Labeling-Tool im Browser.",
      en: "Uses the front camera of a handlebar-mounted smartphone to detect when cyclists look at the display, with face landmarks, head pose and gaze estimation. Plus a viewer and labeling tool in the browser.",
    },
  },
  {
    id: "priobike",
    title: "PrioBike",
    kind: { de: "Forschungsprojekt · TU Dresden", en: "Research project · TU Dresden" },
    start: "2022-04",
    end: "2023-11",
    thumbnail: "/images/priobike.png",
    screenshots: ["/images/priobike-ride.webp"],
    repository: "https://github.com/priobike",
    url: "https://verkehrslage.vkw.tu-dresden.de/de/forschung-1/projekt-priobike-hh-nachhaltigkeit-und-digitalisierung-des-radverkehrs",
    skills: ["flutter", "dart", "python", "docker"],
    chapter: "thesis",
    description: {
      de: "App für Radfahrende in Hamburg. Sie sagt voraus, wann die nächste Ampel grün wird, und empfiehlt das passende Tempo. Ich habe an der App mitentwickelt und unter anderem die Unfallschwerpunkte für die Karte berechnet, wobei mir der Geoinformatik-Teil meines Studiums zugutekam.",
      en: "An app for cyclists in Hamburg. It predicts when the next light turns green and suggests the speed to catch it. I helped develop the app and, among other things, computed the accident hotspots shown on its map, drawing on the geoinformatics part of my degree.",
    },
  },
  {
    id: "pushy-island",
    title: "Pushy Island",
    kind: { de: "Android-Spiel", en: "Android game" },
    start: "2022-01",
    thumbnail: "/images/pushy-island.png",
    repository: "https://github.com/SoWieMarkus/pushy-island-android",
    screenshots: ["/images/screenshots/pushy-logic_gates.webp"],
    skills: ["kotlin", "android-studio", "react", "typescript"],
    chapter: "android",
    description: {
      de: "Ein Android-Remake des Lernwerkstatt-Klassikers mit allen Original-Levels und neuen Logik-Rätseln aus Hebeln, Gattern und Lampen. Dazu ein Level-Editor, dessen Level man als Code teilen kann.",
      en: "An Android remake of the Lernwerkstatt classic with all the original levels and new logic puzzles made of levers, gates and lamps. Plus a level editor whose levels you can share as a code.",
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
    url: "https://play.google.com/store/apps/details?id=markus.wieland.unofficalcupoftheleaderboard",
    screenshots: ["/images/screenshots/cotd-1.webp", "/images/screenshots/cotd-2.webp"],
    skills: ["android-studio", "java"],
    chapter: "android",
    description: {
      de: "Ranglisten und Statistiken zum täglichen Cup of the Day in Trackmania als App. Inzwischen eingestellt, weil trackmania.io das heute zentral anbietet.",
      en: "Leaderboards and stats for Trackmania's daily Cup of the Day as an app. Now discontinued, since trackmania.io offers this centrally today.",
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
    screenshots: [
      "/images/screenshots/dvb-2-departures.webp",
      "/images/screenshots/dvb-3-connections.webp",
      "/images/screenshots/dvb-5-trip.webp",
    ],
    skills: ["kotlin", "android-studio"],
    chapter: "android",
    description: {
      de: "Live-Abfahrten und Verbindungen für Busse, Bahnen und Fähren in Dresden und im ganzen VVO. Über 10.000 Downloads im Play Store.",
      en: "Live departures and connections for buses, trams, trains and ferries in Dresden and the whole VVO area. Over 10,000 downloads on the Play Store.",
    },
  },
];

export const visibleProjects = projects.filter((p) => !p.draft || import.meta.env.DEV);
