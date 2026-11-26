import {
  mysqlTable,
  serial,
  varchar,
  text,
  timestamp,
} from "drizzle-orm/mysql-core";

export const learningProfiles = mysqlTable("learning_profiles", {
  id: serial("id").primaryKey(),
  learnerKey: varchar("learner_key", { length: 64 }).notNull().unique(),
  progressJson: text("progress_json").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type LearningProfile = typeof learningProfiles.$inferSelect;
export type InsertLearningProfile = typeof learningProfiles.$inferInsert;
