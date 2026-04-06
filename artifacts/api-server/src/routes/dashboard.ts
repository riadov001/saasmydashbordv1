import { Router } from "express";
import { eq, desc, sql, and } from "drizzle-orm";
import { db, appsTable, tasksTable, budgetsTable, alertsTable, auditLogsTable, usersTable, expensesTable, metricsTable } from "@workspace/db";
import {
  GetDashboardSummaryResponse,
  GetDashboardActivityResponse,
  GetDashboardFinancialsResponse,
} from "@workspace/api-zod";

const router = Router();

router.get("/dashboard/summary", async (_req, res): Promise<void> => {
  const [totalApps] = await db
    .select({ cnt: sql<number>`count(*)::int` })
    .from(appsTable);

  const [activeApps] = await db
    .select({ cnt: sql<number>`count(*)::int` })
    .from(appsTable)
    .where(eq(appsTable.status, "active"));

  const [budgetAgg] = await db
    .select({
      allocated: sql<number>`coalesce(sum(${budgetsTable.allocated}),0)::float`,
      spent: sql<number>`coalesce(sum(${budgetsTable.spent}),0)::float`,
    })
    .from(budgetsTable);

  const [openTasks] = await db
    .select({ cnt: sql<number>`count(*)::int` })
    .from(tasksTable)
    .where(sql`${tasksTable.status} != 'done'`);

  const [criticalAlerts] = await db
    .select({ cnt: sql<number>`count(*)::int` })
    .from(alertsTable)
    .where(and(eq(alertsTable.severity, "critical"), eq(alertsTable.resolved, false)));

  const apps = await db.select({ mrr: appsTable.mrr }).from(appsTable);
  const totalMrr = apps.reduce((sum, a) => sum + (a.mrr ? Number(a.mrr) : 0), 0);
  const annualRevenue = totalMrr * 12;
  const totalInvested = Number(budgetAgg?.spent ?? 0);
  const averageRoi = totalInvested > 0 ? ((annualRevenue - totalInvested) / totalInvested) * 100 : 0;

  const latestMetrics = await db
    .select({ value: metricsTable.value })
    .from(metricsTable)
    .where(eq(metricsTable.metricType, "cpu"))
    .orderBy(desc(metricsTable.recordedAt))
    .limit(10);

  const resourceUtilization =
    latestMetrics.length > 0
      ? latestMetrics.reduce((sum, m) => sum + Number(m.value), 0) / latestMetrics.length
      : 72;

  res.json(
    GetDashboardSummaryResponse.parse({
      totalApps: totalApps?.cnt ?? 0,
      activeApps: activeApps?.cnt ?? 0,
      totalBudget: budgetAgg?.allocated ?? 0,
      totalSpent: budgetAgg?.spent ?? 0,
      openTasks: openTasks?.cnt ?? 0,
      criticalAlerts: criticalAlerts?.cnt ?? 0,
      averageRoi: Math.round(averageRoi * 10) / 10,
      resourceUtilization: Math.round(resourceUtilization * 10) / 10,
    })
  );
});

router.get("/dashboard/activity", async (_req, res): Promise<void> => {
  const logs = await db
    .select({
      id: auditLogsTable.id,
      action: auditLogsTable.action,
      entity: auditLogsTable.entity,
      entityId: auditLogsTable.entityId,
      details: auditLogsTable.details,
      userName: usersTable.name,
      createdAt: auditLogsTable.createdAt,
    })
    .from(auditLogsTable)
    .leftJoin(usersTable, eq(auditLogsTable.userId, usersTable.id))
    .orderBy(desc(auditLogsTable.createdAt))
    .limit(20);

  const activities = logs.map((log) => ({
    id: log.id,
    type: log.action,
    description: log.details ?? `${log.action} on ${log.entity}`,
    entityType: log.entity,
    entityId: log.entityId ?? 0,
    entityName: log.entity,
    userName: log.userName ?? "System",
    createdAt: log.createdAt.toISOString(),
  }));

  res.json(GetDashboardActivityResponse.parse(activities));
});

router.get("/dashboard/financials", async (_req, res): Promise<void> => {
  const budgets = await db
    .select({ period: budgetsTable.period, allocated: budgetsTable.allocated, spent: budgetsTable.spent })
    .from(budgetsTable);

  const byMonth: Record<string, { budget: number; spent: number }> = {};
  for (const b of budgets) {
    const key = b.period.substring(0, 7);
    if (!byMonth[key]) byMonth[key] = { budget: 0, spent: 0 };
    byMonth[key].budget += Number(b.allocated);
    byMonth[key].spent += Number(b.spent);
  }

  const apps = await db.select({ mrr: appsTable.mrr }).from(appsTable);
  const totalMrr = apps.reduce((sum, a) => sum + (a.mrr ? Number(a.mrr) : 0), 0);

  const months = Object.keys(byMonth)
    .sort()
    .slice(-12)
    .map((month) => ({
      month,
      budget: byMonth[month].budget,
      spent: byMonth[month].spent,
      revenue: totalMrr,
    }));

  const totalBudget = budgets.reduce((sum, b) => sum + Number(b.allocated), 0);
  const totalSpent = budgets.reduce((sum, b) => sum + Number(b.spent), 0);

  res.json(
    GetDashboardFinancialsResponse.parse({
      months,
      totalBudget,
      totalSpent,
      totalRevenue: totalMrr * 12,
    })
  );
});

export default router;
