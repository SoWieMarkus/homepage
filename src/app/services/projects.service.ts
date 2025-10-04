import { Injectable, signal } from '@angular/core';
import type { TSkill } from "../models";
import { Skill } from "../models";

export type Project = {
  startDate: Date;
  endDate?: Date;
  title: string;
  description: string;
  thumbnail: string;
  repository?: string;
  url?: string;
  type: string;
  skills: TSkill[];
}

@Injectable({
  providedIn: 'root'
})
export class ProjectsService {

  public readonly projects = signal<Project[]>([
    {
      startDate: new Date(2025, 4, 1),
      title: "projects.cortex.title",
      description: "projects.cortex.description",
      thumbnail: "images/cortex.png",
      repository: "https://github.com/cobaltcore-dev/cortex",
      url: "https://apeirora.eu/",
      type: "projects.cortex.type",
      skills: [
        Skill.Go,
        Skill.Docker,
        Skill.Kubernetes,
        Skill.PostgreSQL,
        Skill.OpenStack
      ]
    },
    {
      startDate: new Date(2025, 3, 1),
      endDate: new Date(2025, 4, 30),
      title: "projects.batteryvision3d.title",
      description: "projects.batteryvision3d.description",
      thumbnail: "images/batteryvision3d.jpeg",
      url: "https://www.linkedin.com/posts/else42-gmbh_accure-datavisualization-batteryanalytics-activity-7328739288773193728-L9yQ?utm_source=share&utm_medium=member_desktop&rcm=ACoAADcixtsBCYqbA5A_WCfQIVUUKYjGZm9Ir-s",
      type: "projects.batteryvision3d.type",
      skills: [
        Skill.ThreeJS,
        Skill.React,
        Skill.TypeScript
      ]
    },
    {
      startDate: new Date(2024, 10, 1),
      endDate: new Date(2025, 3, 30),
      title: "projects.testweasel.title",
      description: "projects.testweasel.description",
      thumbnail: "images/testweasel.png",
      type: "projects.testweasel.type",
      skills: [
        Skill.Angular,
        Skill.TypeScript,
        Skill.Electron,
        Skill.NodeJS
      ]
    },
    {
      startDate: new Date(2023, 9, 1),
      endDate: new Date(2024, 11, 31),
      title: "projects.windsight3d.title",
      description: "projects.windsight3d.description",
      thumbnail: "images/windsight3d.jpg",
      url: "https://www.linkedin.com/posts/iqony-solutions_windpark-effizienz-transparenz-activity-7244620396954550272-hlL1?utm_source=share&utm_medium=member_desktop&rcm=ACoAADcixtsBCYqbA5A_WCfQIVUUKYjGZm9Ir-s",
      type: "projects.windsight3d.type",
      skills: [
        Skill.ThreeJS,
        Skill.Angular,
        Skill.TypeScript,
        Skill.PostgreSQL,
        Skill.NodeJS,
        Skill.Express,
      ]
    },
    {
      startDate: new Date(2023, 7),
      title: "projects.wheelgpt.title",
      description: "projects.wheelgpt.description",
      thumbnail: "images/wheelgpt.jpeg",
      repository: "https://github.com/SoWieMarkus/wheelgpt",
      url: "https://wheelgpt.dev",
      type: "projects.wheelgpt.type",
      skills: [
        Skill.TypeScript,
        Skill.NodeJS,
        Skill.Angular,
        Skill.Express,
        Skill.TypeScript,
        Skill.Prisma,
        Skill.SQLite,
      ]
    },
    {
      startDate: new Date(2023, 5, 1),
      endDate: new Date(2023, 11, 15),
      title: "projects.thesis.title",
      description: "projects.thesis.description",
      thumbnail: "icons/tud.svg",
      repository: "https://github.com/SoWieMarkus/diploma-thesis",
      url: "https://www.tu-dresden.de/ing/informatik/dfki",
      type: "projects.thesis.type",
      skills: [
        Skill.Python,
        Skill.PyTorch,
        Skill.TensorFlow,
        Skill.Angular,
        Skill.ThreeJS,
        Skill.NodeJS,
        Skill.TypeScript
      ]
    },
    {
      startDate: new Date(2022, 3, 1),
      endDate: new Date(2023, 10, 30),
      title: "projects.priobike.title",
      description: "projects.priobike.description",
      thumbnail: "images/priobike.png",
      repository: "https://github.com/priobike",
      url: "https://verkehrslage.vkw.tu-dresden.de/de/forschung-1/projekt-priobike-hh-nachhaltigkeit-und-digitalisierung-des-radverkehrs",
      type: "projects.priobike.type",
      skills: [
        Skill.Flutter,
        Skill.Dart,
        Skill.Docker,
        Skill.Python
      ]
    },
    {
      startDate: new Date(2022, 0, 1),
      title: "projects.pushy-island.title",
      description: "projects.pushy-island.description",
      thumbnail: "images/pushy-island.png",
      repository: "https://github.com/SoWieMarkus/pushy-island-android",
      type: "projects.pushy-island.type",
      skills: [
        Skill.AndroidStudio,
        Skill.Java,
        Skill.HTML,
      ]
    },
    {
      startDate: new Date(2021, 3, 1),
      title: "projects.dvb.title",
      description: "projects.dvb.description",
      thumbnail: "images/dvb.png",
      repository: "https://github.com/SoWieMarkus/dvb-fahrplan",
      url: "https://play.google.com/store/apps/details?id=markus.wieland.dvbfahrplan",
      type: "projects.dvb.type",
      skills: [
        Skill.AndroidStudio,
        Skill.Java,
      ]
    },
    {
      startDate: new Date(2021, 3, 1),
      endDate: new Date(2024, 8),
      title: "projects.cotd-leaderboard.title",
      description: "projects.cotd-leaderboard.description",
      thumbnail: "images/cotd.png",
      repository: "https://github.com/SoWieMarkus/trackmania-cotd-app",
      type: "projects.cotd-leaderboard.type",
      skills: [
        Skill.AndroidStudio,
        Skill.Java,
        Skill.Spring
      ]
    }
  ]);
}
