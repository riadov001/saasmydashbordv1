import { Router } from "express";
import { eq, and, sql } from "drizzle-orm";
import { db, budgetsTable, expensesTable, appsTable } from "@workspace/db";
import {
  ListBudgetsResponse,
  CreateBudgetBody,
  UpdateBudgetParams,
  UpdateBudgetBody,
  UpdateBudgetResponse,
  DeleteBudgetParams,
  ListExpensesQueryParams,
  ListExpensesResponse,
  CreateExpenseBody,
  UpdateExpenseParams,
  UpdateExpenseBody,
  UpdateExpenseResponse,
  DeleteExpenseParams,
  GetRoiReportResponse,
} from "@workspace/api-zod";

const router = Router();

// ── Budgets ──────────────────────────────────────────────────────────────────

router.get("/finance/budgets", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      id: budgetsTable.id,
      appId: budgetsTable.appId,
      appName: appsTable.name,
      name: budgetsTable.name,
      category: budgetsTable.category,
      allocated: budgetsTable.allocated,
      spent: budgetsTable.spent,
      period: budgetsTable.period,
      createdAt: budgetsTable.createdAt,
    })
    .from(budgetsTable)
    .leftJoin(appsTable, eq(budgetsTable.appId, appsTable.id));

  const formatted = rows.map((r) => ({
    ...r,
    allocated: Number(r.allocated),
    spent: Number(r.spent),
    createdAt: r.createdAt.toISOString(),
  }));

  res.json(ListBudgetsResponse.parse(formatted));
});

router.post("/finance/budgets", async (req, res): Promise<void> => {
  const parsed = CreateBudgetBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [budget] = await db.insert(budgetsTable).values(parsed.data).returning();

  const app = budget.appId
    ? await db.select({ name: appsTable.name }).from(appsTable).where(eq(appsTable.id, budget.appId))
    : [];

  res.status(201).json({
    ...budget,
    appName: app[0]?.name ?? null,
    allocated: Number(budget.allocated),
    spent: Number(budget.spent),
    createdAt: budget.createdAt.toISOString(),
  });
});

router.patch("/finance/budgets/:id", async (req, res): Promise<void> => {
  const params = UpdateBudgetParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = UpdateBudgetBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const updates: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(body.data)) {
    if (v !== null && v !== undefined) updates[k] = v;
  }

  const [budget] = await db
    .update(budgetsTable)
    .set(updates)
    .where(eq(budgetsTable.id, params.data.id))
    .returning();

  if (!budget) {
    res.status(404).json({ error: "Budget not found" });
    return;
  }

  const app = budget.appId
    ? await db.select({ name: appsTable.name }).from(appsTable).where(eq(appsTable.id, budget.appId))
    : [];

  res.json(
    UpdateBudgetResponse.parse({
      ...budget,
      appName: app[0]?.name ?? null,
      allocated: Number(budget.allocated),
      spent: Number(budget.spent),
      createdAt: budget.createdAt.toISOString(),
    })
  );
});

router.delete("/finance/budgets/:id", async (req, res): Promise<void> => {
  const params = DeleteBudgetParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [b] = await db.delete(budgetsTable).where(eq(budgetsTable.id, params.data.id)).returning();
  if (!b) {
    res.status(404).json({ error: "Budget not found" });
    return;
  }

  res.sendStatus(204);
});

// ── Expenses ─────────────────────────────────────────────────────────────────

router.get("/finance/expenses", async (req, res): Promise<void> => {
  const query = ListExpensesQueryParams.safeParse(req.query);
  const conditions = [];
  if (query.success) {
    if (query.data.appId) conditions.push(eq(expensesTable.appId, query.data.appId));
    if (query.data.category) conditions.push(eq(expensesTable.category, query.data.category));
  }

  const rows = await db
    .select({
      id: expensesTable.id,
      appId: expensesTable.appId,
      appName: appsTable.name,
      budgetId: expensesTable.budgetId,
      title: expensesTable.title,
      amount: expensesTable.amount,
      category: expensesTable.category,
      vendor: expensesTable.vendor,
      date: expensesTable.date,
      notes: expensesTable.notes,
      createdAt: expensesTable.createdAt,
    })
    .from(expensesTable)
    .leftJoin(appsTable, eq(expensesTable.appId, appsTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined);

  const formatted = rows.map((r) => ({
    ...r,
    amount: Number(r.amount),
    createdAt: r.createdAt.toISOString(),
  }));

  res.json(ListExpensesResponse.parse(formatted));
});

router.post("/finance/expenses", async (req, res): Promise<void> => {
  const parsed = CreateExpenseBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [expense] = await db.insert(expensesTable).values(parsed.data).returning();

  const app = expense.appId
    ? await db.select({ name: appsTable.name }).from(appsTable).where(eq(appsTable.id, expense.appId))
    : [];

  res.status(201).json({
    ...expense,
    appName: app[0]?.name ?? null,
    amount: Number(expense.amount),
    createdAt: expense.createdAt.toISOString(),
  });
});

router.patch("/finance/expenses/:id", async (req, res): Promise<void> => {
  const params = UpdateExpenseParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = UpdateExpenseBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const updates: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(body.data)) {
    if (v !== null && v !== undefined) updates[k] = v;
  }

  const [expense] = await db
    .update(expensesTable)
    .set(updates)
    .where(eq(expensesTable.id, params.data.id))
    .returning();

  if (!expense) {
    res.status(404).json({ error: "Expense not found" });
    return;
  }

  res.json(
    UpdateExpenseResponse.parse({
      ...expense,
      amount: Number(expense.amount),
      createdAt: expense.createdAt.toISOString(),
    })
  );
});

router.delete("/finance/expenses/:id", async (req, res): Promise<void> => {
  const params = DeleteExpenseParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [e] = await db.delete(expensesTable).where(eq(expensesTable.id, params.data.id)).returning();
  if (!e) {
    res.status(404).json({ error: "Expense not found" });
    return;
  }

  res.sendStatus(204);
});

// ── ROI Report ────────────────────────────────────────────────────────────────

router.get("/finance/roi", async (_req, res): Promise<void> => {
  const apps = await db.select().from(appsTable);

  const roiData = await Promise.all(
    apps.map(async (app) => {
      const [budgetAgg] = await db
        .select({ spent: sql<number>`coalesce(sum(${budgetsTable.spent}),0)::float` })
        .from(budgetsTable)
        .where(eq(budgetsTable.appId, app.id));

      const [expenseAgg] = await db
        .select({ total: sql<number>`coalesce(sum(${expensesTable.amount}),0)::float` })
        .from(expensesTable)
        .where(eq(expensesTable.appId, app.id));

      const totalInvested = (budgetAgg?.spent ?? 0) + (expenseAgg?.total ?? 0);
      const mrr = app.mrr ? Number(app.mrr) : 0;
      const annualRevenue = mrr * 12;
      const roi = totalInvested > 0 ? ((annualRevenue - totalInvested) / totalInvested) * 100 : 0;

      return {
        appId: app.id,
        appName: app.name,
        totalInvested,
        totalRevenue: annualRevenue,
        roi: Math.round(roi * 10) / 10,
        mrr: mrr || null,
      };
    })
  );

  res.json(GetRoiReportResponse.parse(roiData));
});

export default router;
