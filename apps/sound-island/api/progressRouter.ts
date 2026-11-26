import { z } from "zod";
import { TRPCError } from "@trpc/server";
import {
  learnerIdSchema,
  learningProgressSchema,
  type LearningProgress,
} from "@contracts/progress";
import { createRouter, publicQuery } from "./middleware";
import { findProgress, upsertProgress } from "./queries/progress";

type ProgressResult = {
  progress: LearningProgress | null;
  updatedAt: Date | null;
};

function parseStoredProgress(value: string): LearningProgress {
  try {
    return learningProgressSchema.parse(JSON.parse(value));
  } catch {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Stored learning progress is invalid",
    });
  }
}

export const progressRouter = createRouter({
  get: publicQuery
    .input(z.object({ learnerId: learnerIdSchema }))
    .query(async ({ input }): Promise<ProgressResult> => {
      const row = await findProgress(input.learnerId);
      if (!row) return { progress: null, updatedAt: null };
      return {
        progress: parseStoredProgress(row.progressJson),
        updatedAt: row.updatedAt,
      };
    }),

  save: publicQuery
    .input(
      z.object({
        learnerId: learnerIdSchema,
        progress: learningProgressSchema,
      }),
    )
    .mutation(async ({ input }): Promise<ProgressResult> => {
      const row = await upsertProgress(
        input.learnerId,
        JSON.stringify(input.progress),
      );
      return {
        progress: row ? parseStoredProgress(row.progressJson) : null,
        updatedAt: row?.updatedAt ?? null,
      };
    }),
});
