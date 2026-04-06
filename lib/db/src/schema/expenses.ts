import { pgTable, text, serial, timestamp, integer, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { appsTable } from "./apps";
import { budgetsTable } from "./budgets";

export const expensesTable = pgTable("expenses", {
  id: serial("id").primaryKey(),
  appId: integer("app_id").references(() => appsTable.id, { onDelete: "set null" }),
  budgetId: integer("budget_id").references(() => budgetsTable.id, { onDelete: "set null" }),
  title: text("title").notNull(),
  amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
  category: text("category").notNull().default("other"),
  vendor: text("vendor"),
  date: text("date").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertExpenseSchema = createInsertSchema(expensesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertExpense = z.infer<typeof insertExpenseSchema>;
export type Expense = typeof expensesTable.$inferSelect;
