import { z } from "zod";
import { SkillSchema } from "./skill";
import { ProjectSchema } from "./project";
import { EducationSchema } from "./education";
import { WorkExperienceSchema } from "./work-experience";

export const CVSchema = z.object({
    fallbackLanguage: z.string(),
    languages: z.object({
        code: z.string(),
        name: z.string(),
        flag: z.string()
    }).array(),
    profile: z.object({
        name: z.string(),
        title: z.string(),
        socials: z.object({
            email: z.email().optional(),
            linkedin: z.url().optional(),
            github: z.url().optional(),
        }),
        importantSkills: z.string().array(),
        picture: z.string(),
    }),
    skills: z.record(z.string(), SkillSchema),
    projects: ProjectSchema.array(),
    education: EducationSchema.array(),
    workExperience: WorkExperienceSchema.array()
});

export type CV = z.infer<typeof CVSchema>;