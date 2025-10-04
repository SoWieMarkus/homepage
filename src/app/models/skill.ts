import z from "zod";

export const SkillSchema = z.object({
  name: z.string(),
  icon: z.string(),
  experience: z.number(),
  category: z.array(z.string()),
});

export type TSkill = z.infer<typeof SkillSchema>;

