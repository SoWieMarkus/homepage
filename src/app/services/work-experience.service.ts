import { Injectable, signal } from '@angular/core';
import { Technology } from '../models/technology';
import { Technologies } from '../models';

export type WorkExperience = {
  startDate: Date;
  endDate?: Date;
  role: string;
  company: string;
  location: string;
  description: string;
  technologies: Technology[];
}


@Injectable({
  providedIn: 'root'
})
export class WorkExperienceService {

  public readonly workExperiences = signal<WorkExperience[]>([
    {
      startDate: new Date(2025, 4, 1),
      role: "work.sap.role",
      company: "work.sap.company",
      description: "work.sap.description",
      location: "common.location.berlin",
      technologies: [
        Technologies.Go,
        Technologies.Docker,
        Technologies.Kubernetes,
        Technologies.OpenStack,
      ]
    },
    {
      startDate: new Date(2024, 0, 1),
      endDate: new Date(2025, 3, 30),
      role: "work.else42.full.role",
      company: "work.else42.company",
      description: "work.else42.full.description",
      location: "common.location.dresden",
      technologies: [
        Technologies.Angular,
        Technologies.React,
        Technologies.TypeScript,
        Technologies.NodeJS,
        Technologies.ThreeJS,
        Technologies.Prisma,
        Technologies.PostgreSQL,
        Technologies.Electron,
        Technologies.Playwright,
      ]
    },
    {
      startDate: new Date(2022, 10, 1),
      endDate: new Date(2023, 9, 30),
      role: "work.tud.role",
      company: "work.tud.company",
      description: "work.tud.description",
      location: "common.location.dresden",
      technologies: [
        Technologies.Flutter,
        Technologies.Dart,
        Technologies.Python,
        Technologies.Docker
      ]
    },
    {
      startDate: new Date(2021, 3),
      endDate: new Date(2023, 11),
      role: "work.else42.student.role",
      company: "work.else42.company",
      description: "work.else42.student.description",
      location: "common.location.dresden",
      technologies: [
        Technologies.Angular,
        Technologies.TypeScript,
        Technologies.NodeJS,
        Technologies.ThreeJS,
        Technologies.d3,
        Technologies.PHP
      ]
    },
    {
      startDate: new Date(2019, 7),
      endDate: new Date(2021, 2),
      role: "work.ipms.role",
      company: "work.ipms.company",
      description: "work.ipms.description",
      location: "common.location.dresden",
      technologies: [
        Technologies.Java,
        Technologies.PHP,
        Technologies.Selenium,
        Technologies.MySQL
      ]
    }
  ]);
}
