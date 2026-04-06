import { Router } from "express";
import { eq, and, desc } from "drizzle-orm";
import { db, metricsTable, alertsTable, appsTable } from "@workspace/db";
import {
  ListMetricsQueryParams,
  ListMetricsResponse,
  CreateMetricBody,
  ListAlertsQueryParams,
  ListAlertsResponse,
  CreateAlertBody,
  ResolveAlertParams,
  ResolveAlertResponse,
  GetMonitoringStatusResponse,
} from "@workspace/api-zod";

const router = Router();

router.get("/monitoring/metrics", async (req, res): Promise<void> => {
  const query = ListMetricsQueryParams.safeParse(req.query);
  const conditions = [];
  if (query.success && query.data.appId) {
    conditions.push(eq(metricsTable.appId, query.data.appId));
  }

  const rows = await db
    .select({
      id: metricsTable.id,
      appId: metricsTable.appId,
      appName: appsTable.name,
      metricType: metricsTable.metricType,
      value: metricsTable.value,
      unit: metricsTable.unit,
      recordedAt: metricsTable.recordedAt,
    })
    .from(metricsTable)
    .leftJoin(appsTable, eq(metricsTable.appId, appsTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(metricsTable.recordedAt))
    .limit(500);

  const formatted = rows.map((r) => ({
    ...r,
    value: Number(r.value),
    recordedAt: r.recordedAt.toISOString(),
  }));

  res.json(ListMetricsResponse.parse(formatted));
});

router.post("/monitoring/metrics", async (req, res): Promise<void> => {
  const parsed = CreateMetricBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [metric] = await db.insert(metricsTable).values(parsed.data).returning();
  const [app] = await db
    .select({ name: appsTable.name })
    .from(appsTable)
    .where(eq(appsTable.id, metric.appId));

  res.status(201).json({
    ...metric,
    appName: app?.name ?? null,
    value: Number(metric.value),
    recordedAt: metric.recordedAt.toISOString(),
  });
});

router.get("/monitoring/alerts", async (req, res): Promise<void> => {
  const query = ListAlertsQueryParams.safeParse(req.query);
  const conditions = [];
  if (query.success) {
    if (query.data.appId) conditions.push(eq(alertsTable.appId, query.data.appId));
    if (query.data.severity) conditions.push(eq(alertsTable.severity, query.data.severity));
    if (query.data.resolved !== null && query.data.resolved !== undefined) {
      conditions.push(eq(alertsTable.resolved, query.data.resolved));
    }
  }

  const rows = await db
    .select({
      id: alertsTable.id,
      appId: alertsTable.appId,
      appName: appsTable.name,
      title: alertsTable.title,
      description: alertsTable.description,
      severity: alertsTable.severity,
      type: alertsTable.type,
      resolved: alertsTable.resolved,
      resolvedAt: alertsTable.resolvedAt,
      createdAt: alertsTable.createdAt,
    })
    .from(alertsTable)
    .leftJoin(appsTable, eq(alertsTable.appId, appsTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(alertsTable.createdAt));

  const formatted = rows.map((r) => ({
    ...r,
    resolvedAt: r.resolvedAt ? r.resolvedAt.toISOString() : null,
    createdAt: r.createdAt.toISOString(),
  }));

  res.json(ListAlertsResponse.parse(formatted));
});

router.post("/monitoring/alerts", async (req, res): Promise<void> => {
  const parsed = CreateAlertBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [alert] = await db.insert(alertsTable).values(parsed.data).returning();

  const app = alert.appId
    ? await db.select({ name: appsTable.name }).from(appsTable).where(eq(appsTable.id, alert.appId))
    : [];

  res.status(201).json({
    ...alert,
    appName: app[0]?.name ?? null,
    resolvedAt: null,
    createdAt: alert.createdAt.toISOString(),
  });
});

router.patch("/monitoring/alerts/:id/resolve", async (req, res): Promise<void> => {
  const params = ResolveAlertParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [alert] = await db
    .update(alertsTable)
    .set({ resolved: true, resolvedAt: new Date() })
    .where(eq(alertsTable.id, params.data.id))
    .returning();

  if (!alert) {
    res.status(404).json({ error: "Alert not found" });
    return;
  }

  const app = alert.appId
    ? await db.select({ name: appsTable.name }).from(appsTable).where(eq(appsTable.id, alert.appId))
    : [];

  res.json(
    ResolveAlertResponse.parse({
      ...alert,
      appName: app[0]?.name ?? null,
      resolvedAt: alert.resolvedAt ? alert.resolvedAt.toISOString() : null,
      createdAt: alert.createdAt.toISOString(),
    })
  );
});

router.get("/monitoring/status", async (_req, res): Promise<void> => {
  const apps = await db.select().from(appsTable);

  const statuses = await Promise.all(
    apps.map(async (app) => {
      const [activeAlerts] = await db
        .select({
          cnt: db.$count(alertsTable, and(eq(alertsTable.appId, app.id), eq(alertsTable.resolved, false))),
        })
        .from(alertsTable)
        .where(and(eq(alertsTable.appId, app.id), eq(alertsTable.resolved, false)));

      const alertCount = Number(activeAlerts?.cnt ?? 0);

      const [latestMetric] = await db
        .select()
        .from(metricsTable)
        .where(and(eq(metricsTable.appId, app.id), eq(metricsTable.metricType, "uptime")))
        .orderBy(desc(metricsTable.recordedAt))
        .limit(1);

      const uptime = latestMetric ? Number(latestMetric.value) : null;

      let status = "healthy";
      if (app.status === "deprecated" || app.status === "archived") {
        status = "unknown";
      } else if (alertCount > 0 && uptime !== null && uptime < 95) {
        status = "down";
      } else if (alertCount > 0 || (uptime !== null && uptime < 99)) {
        status = "degraded";
      }

      return {
        appId: app.id,
        appName: app.name,
        status,
        uptime,
        lastChecked: latestMetric ? latestMetric.recordedAt.toISOString() : null,
        activeAlerts: alertCount,
      };
    })
  );

  res.json(GetMonitoringStatusResponse.parse(statuses));
});

export default router;
