import z from "zod";

export const EducationSchema = z.object({
    startDate: z.string().transform((date) => new Date(date)),
    endDate: z.string().transform((date) => new Date(date)).optional(),
    degree: z.string(),
    institution: z.string(),
    location: z.string(),
    specialization: z.array(z.object({
        title: z.string(),
        description: z.string()
    }))
});

export type Education = z.infer<typeof EducationSchema>;