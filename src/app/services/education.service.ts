import { Injectable, signal } from '@angular/core';

export type Education = {
  startDate: Date;
  endDate?: Date;
  degree: string;
  institution: string;
  location: string;
  specialization: { title: string, description: string }[];
}

@Injectable({
  providedIn: 'root'
})
export class EducationService {

  public readonly education = signal<Education[]>([
    {
      startDate: new Date(2018, 9),
      endDate: new Date(2023, 11),
      degree: "education.tud.degree",
      institution: "education.tud.institution",
      location: "common.location.dresden",
      specialization: [
        {
          title: "education.tud.specialization.minor.title",
          description: "education.tud.specialization.minor.description"
        },
        {
          title: "education.tud.specialization.major.title",
          description: "education.tud.specialization.major.description"
        },
        {
          title: "education.tud.specialization.thesis.title",
          description: "education.tud.specialization.thesis.description"
        },
        {
          title: "education.tud.specialization.final-grade.title",
          description: "education.tud.specialization.final-grade.description"
        }
      ]
    },
    {
      startDate: new Date(2010, 7),
      endDate: new Date(2018, 5),
      degree: "education.jah.degree",
      institution: "education.jah.institution",
      location: "common.location.dresden",
      specialization: [
        {
          title: "education.jah.specialization.subjects.title",
          description: "education.jah.specialization.subjects.description"
        },
        {
          title: "education.jah.specialization.thesis.title",
          description: "education.jah.specialization.thesis.description"
        }
      ]
    }
  ]);
}
