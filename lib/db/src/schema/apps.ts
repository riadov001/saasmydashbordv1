import { pgTable, text, serial, timestamp, integer, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const appsTable = pgTable("apps", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  type: text("type").notNull().default("saas"),
  status: text("status").notNull().default("planning"),
  platform: text("platform"),
  techStack: text("tech_stack"),
  ownerId: integer("owner_id").references(() => usersTable.id, { onDelete: "set null" }),
  startDate: text("start_date"),
  launchDate: text("launch_date"),
  mrr: numeric("mrr", { precision: 12, scale: 2 }),
  users: integer("users"),
  complexityScore: integer("complexity_score"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertAppSchema = createInsertSchema(appsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertApp = z.infer<typeof insertAppSchema>;
export type App = typeof appsTable.$inferSelect;
