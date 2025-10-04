import z from "zod";

export const WorkExperienceSchema = z.object({
    startDate: z.string().transform((date) => new Date(date)),
    endDate: z.string().transform((date) => new Date(date)).optional(),
    role: z.string(),
    company: z.string(),
    location: z.string(),
    description: z.string(),
    skills: z.array(z.string())
});

export type WorkExperience = z.infer<typeof WorkExperienceSchema>;
