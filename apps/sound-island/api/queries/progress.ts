import { eq } from "drizzle-orm";
import { learningProfiles, type LearningProfile } from "@db/schema";
import { getDb } from "./connection";

export async function findProgress(learnerKey: string): Promise<LearningProfile | undefined> {
  const rows = await getDb()
    .select()
    .from(learningProfiles)
    .where(eq(learningProfiles.learnerKey, learnerKey))
    .limit(1);
  return rows[0];
}

export async function upsertProgress(learnerKey: string, progressJson: string) {
  const now = new Date();
  await getDb()
    .insert(learningProfiles)
    .values({ learnerKey, progressJson, updatedAt: now })
    .onDuplicateKeyUpdate({
      set: { progressJson, updatedAt: now },
    });
  return findProgress(learnerKey);
}
