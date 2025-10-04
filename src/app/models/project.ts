import z from "zod";

export const ProjectSchema = z.object({
    startDate: z.string().transform((date) => new Date(date)),
    endDate: z.string().transform((date) => new Date(date)).optional(),
    title: z.string(),
    description: z.string(),
    thumbnail: z.string(),
    repository: z.string().url().optional(),
    url: z.string().url().optional(),
    type: z.string(),
    skills: z.array(z.string())
});

export type Project = z.infer<typeof ProjectSchema>;