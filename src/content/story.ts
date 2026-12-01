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
    id: "thesis",
    year: "2023",
    kicker: { de: "Studium · Diplomarbeit", en: "University · Diploma thesis" },
    title: { de: "Grüne Welle am Lenker", en: "A green wave on the handlebar" },
    text: {
      de: "An der TU Dresden habe ich an PrioBike mitentwickelt, einer App, die Radfahrenden in Hamburg sagt, wie schnell sie fahren müssen, um die nächste Ampel bei Grün zu erwischen. Nur: Wer aufs Handy schaut, schaut nicht auf die Straße. In meiner Diplomarbeit habe ich deshalb ein System entwickelt, das über die Frontkamera erkennt, wann jemand aufs Display blickt, um bei Testfahrten ablenkende Ansichten der App zu finden.",
      en: "At TU Dresden I helped develop PrioBike, an app that tells cyclists in Hamburg how fast to ride to catch the next light on green. The catch: if you are looking at your phone, you are not looking at the road. So for my diploma thesis I built a system that uses the front camera to detect when someone looks at the display, to find the app's distracting screens during test rides.",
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
      de: "Neben dem Studium war ich am Fraunhofer IPMS und habe dort an internen Tools für Messdaten gearbeitet. Aus diesem Umfeld ist else42 entstanden, wo ich erst als Werkstudent und nach dem Studium als Software Engineer weitergemacht habe. Wir haben digitale Zwillinge für erneuerbare Energien gebaut: Wind- und Solarparks oder Batteriespeicher als 3D-Modell im Browser, an dem Betreiber ihre Daten besser verstehen und Probleme schneller finden. An Planung und Umsetzung war ich als Lead maßgeblich beteiligt.",
      en: "Alongside my studies I worked at Fraunhofer IPMS on internal tools for measurement data. That is where else42 came from, and I carried on there, first as a working student and after graduating as a software engineer. We built digital twins for renewable energy: wind and solar parks or battery storage as 3D models in the browser, helping operators understand their data and find problems faster. As lead, I played a key part in planning and building them.",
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
      de: "Heute bin ich Cloud Native Developer bei SAP und arbeite vor allem an Cortex. Das ist ein Scheduling-Service, den wir als Teil eines EU-Projekts für eine souveräne europäische Open-Source-Cloud bauen. Er entscheidet, wo im Rechenzentrum eine VM landet. Dafür entwickeln wir Kubernetes-Operatoren, die das Workload-Management in unserer Infrastruktur übernehmen. Daneben arbeite ich an einer Lösung, die sichtbar macht, wie ausgelastet unsere Rechenzentren gerade sind und wie sich die Auslastung voraussichtlich entwickeln wird. Mit dieser Prognose lässt sich rechtzeitig planen, wann neue Hardware gebraucht wird. Visualisiert wird das mit Perses, einem Open-Source-Tool für Monitoring-Dashboards. Dafür fehlende Features im damals noch recht jungen Perses habe ich selbst beigetragen. Für diese Lösung wurde ich mit dem SAP-internen Stride Award ausgezeichnet.",
      en: "Today I am a cloud native developer at SAP, working mainly on Cortex, a scheduling service we are building as part of an EU project for a sovereign European open-source cloud. It decides where in the data center a VM lands. To do that, we build Kubernetes operators that handle workload management across our infrastructure. I am also working on a solution that shows how busy our data centers are right now and how their utilization is likely to develop. With this forecast, we can plan ahead for when new hardware is needed. It is visualized with Perses, an open-source tool for monitoring dashboards. Features the still fairly young Perses was missing back then, I contributed myself. This solution earned me SAP's internal Stride Award.",
    },
    links: [
      { label: "Cortex", href: "https://github.com/cobaltcore-dev/cortex" },
      { label: "Perses", href: "https://github.com/perses/perses" },
    ],
  },
];
