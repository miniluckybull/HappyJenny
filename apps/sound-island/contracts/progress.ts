import { z } from "zod";

export const graphemeProgressSchema = z.object({
  seen: z.number().int().min(0).max(100000),
  firstTry: z.number().int().min(0).max(100000),
  streak: z.number().int().min(0).max(100000),
  lastSeen: z.string().max(40),
});

export const learningProgressSchema = z.object({
  version: z.literal(1),
  nickname: z.string().min(1).max(20),
  stars: z.number().int().min(0).max(1000000),
  sessions: z.number().int().min(0).max(100000),
  totalMappings: z.number().int().min(0).max(1000000),
  firstTryMappings: z.number().int().min(0).max(1000000),
  graphemes: z.record(z.string().regex(/^[a-z]{1,3}$/), graphemeProgressSchema),
  recentWords: z.array(z.string().max(24)).max(12),
  updatedAt: z.string().max(40),
});

export type GraphemeProgress = z.infer<typeof graphemeProgressSchema>;
export type LearningProgress = z.infer<typeof learningProgressSchema>;

export const learnerIdSchema = z
  .string()
  .regex(/^[a-zA-Z0-9-]{8,64}$/, "Invalid learner id");
