import { pgTable, text, serial, timestamp, integer, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { appsTable } from "./apps";

export const budgetsTable = pgTable("budgets", {
  id: serial("id").primaryKey(),
  appId: integer("app_id").references(() => appsTable.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  category: text("category").notNull().default("development"),
  allocated: numeric("allocated", { precision: 14, scale: 2 }).notNull().default("0"),
  spent: numeric("spent", { precision: 14, scale: 2 }).notNull().default("0"),
  period: text("period").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertBudgetSchema = createInsertSchema(budgetsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertBudget = z.infer<typeof insertBudgetSchema>;
export type Budget = typeof budgetsTable.$inferSelect;
