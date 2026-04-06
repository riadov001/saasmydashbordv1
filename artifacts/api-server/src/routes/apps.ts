import { Router } from "express";
import { eq, sql } from "drizzle-orm";
import { db, appsTable, usersTable, tasksTable, budgetsTable, alertsTable, risksTable, allocationsTable } from "@workspace/db";
import {
  ListAppsQueryParams,
  ListAppsResponse,
  CreateAppBody,
  GetAppParams,
  GetAppResponse,
  UpdateAppParams,
  UpdateAppBody,
  UpdateAppResponse,
  DeleteAppParams,
  GetAppStatsParams,
  GetAppStatsResponse,
} from "@workspace/api-zod";

const router = Router();

router.get("/apps", async (req, res): Promise<void> => {
  const query = ListAppsQueryParams.safeParse(req.query);
  let rows = await db
    .select({
      id: appsTable.id,
      name: appsTable.name,
      description: appsTable.description,
      type: appsTable.type,
      status: appsTable.status,
      platform: appsTable.platform,
      techStack: appsTable.techStack,
      ownerId: appsTable.ownerId,
      ownerName: usersTable.name,
      startDate: appsTable.startDate,
      launchDate: appsTable.launchDate,
      mrr: appsTable.mrr,
      users: appsTable.users,
      complexityScore: appsTable.complexityScore,
      createdAt: appsTable.createdAt,
      updatedAt: appsTable.updatedAt,
    })
    .from(appsTable)
    .leftJoin(usersTable, eq(appsTable.ownerId, usersTable.id));

  if (query.success) {
    if (query.data.status) {
      rows = rows.filter((r) => r.status === query.data.status);
    }
    if (query.data.type) {
      rows = rows.filter((r) => r.type === query.data.type);
    }
  }

  const formatted = rows.map((r) => ({
    ...r,
    mrr: r.mrr ? Number(r.mrr) : null,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  }));

  res.json(ListAppsResponse.parse(formatted));
});

router.post("/apps", async (req, res): Promise<void> => {
  const parsed = CreateAppBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [app] = await db.insert(appsTable).values(parsed.data).returning();
  const owner = app.ownerId
    ? await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, app.ownerId))
    : [];

  res.status(201).json(
    GetAppResponse.parse({
      ...app,
      mrr: app.mrr ? Number(app.mrr) : null,
      ownerName: owner[0]?.name ?? null,
      createdAt: app.createdAt.toISOString(),
      updatedAt: app.updatedAt.toISOString(),
    })
  );
});

router.get("/apps/:id", async (req, res): Promise<void> => {
  const params = GetAppParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [row] = await db
    .select({
      id: appsTable.id,
      name: appsTable.name,
      description: appsTable.description,
      type: appsTable.type,
      status: appsTable.status,
      platform: appsTable.platform,
      techStack: appsTable.techStack,
      ownerId: appsTable.ownerId,
      ownerName: usersTable.name,
      startDate: appsTable.startDate,
      launchDate: appsTable.launchDate,
      mrr: appsTable.mrr,
      users: appsTable.users,
      complexityScore: appsTable.complexityScore,
      createdAt: appsTable.createdAt,
      updatedAt: appsTable.updatedAt,
    })
    .from(appsTable)
    .leftJoin(usersTable, eq(appsTable.ownerId, usersTable.id))
    .where(eq(appsTable.id, params.data.id));

  if (!row) {
    res.status(404).json({ error: "App not found" });
    return;
  }

  res.json(
    GetAppResponse.parse({
      ...row,
      mrr: row.mrr ? Number(row.mrr) : null,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    })
  );
});

router.patch("/apps/:id", async (req, res): Promise<void> => {
  const params = UpdateAppParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = UpdateAppBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const updates: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(body.data)) {
    if (v !== null && v !== undefined) updates[k] = v;
  }

  const [app] = await db
    .update(appsTable)
    .set(updates)
    .where(eq(appsTable.id, params.data.id))
    .returning();

  if (!app) {
    res.status(404).json({ error: "App not found" });
    return;
  }

  const owner = app.ownerId
    ? await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, app.ownerId))
    : [];

  res.json(
    UpdateAppResponse.parse({
      ...app,
      mrr: app.mrr ? Number(app.mrr) : null,
      ownerName: owner[0]?.name ?? null,
      createdAt: app.createdAt.toISOString(),
      updatedAt: app.updatedAt.toISOString(),
    })
  );
});

router.delete("/apps/:id", async (req, res): Promise<void> => {
  const params = DeleteAppParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [app] = await db.delete(appsTable).where(eq(appsTable.id, params.data.id)).returning();
  if (!app) {
    res.status(404).json({ error: "App not found" });
    return;
  }

  res.sendStatus(204);
});

router.get("/apps/:id/stats", async (req, res): Promise<void> => {
  const params = GetAppStatsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const id = params.data.id;

  const [tasksAgg] = await db
    .select({
      total: sql<number>`count(*)::int`,
      done: sql<number>`count(*) filter (where ${tasksTable.status} = 'done')::int`,
    })
    .from(tasksTable)
    .where(eq(tasksTable.appId, id));

  const [budgetAgg] = await db
    .select({
      allocated: sql<number>`coalesce(sum(${budgetsTable.allocated}),0)::float`,
      spent: sql<number>`coalesce(sum(${budgetsTable.spent}),0)::float`,
    })
    .from(budgetsTable)
    .where(eq(budgetsTable.appId, id));

  const [alertsCount] = await db
    .select({ cnt: sql<number>`count(*)::int` })
    .from(alertsTable)
    .where(eq(alertsTable.appId, id));

  const [risksCount] = await db
    .select({ cnt: sql<number>`count(*)::int` })
    .from(risksTable)
    .where(eq(risksTable.appId, id));

  const [teamCount] = await db
    .select({ cnt: sql<number>`count(distinct ${allocationsTable.resourceId})::int` })
    .from(allocationsTable)
    .where(eq(allocationsTable.appId, id));

  res.json(
    GetAppStatsResponse.parse({
      appId: id,
      tasksTotal: tasksAgg?.total ?? 0,
      tasksDone: tasksAgg?.done ?? 0,
      budgetAllocated: budgetAgg?.allocated ?? 0,
      budgetSpent: budgetAgg?.spent ?? 0,
      activeAlerts: alertsCount?.cnt ?? 0,
      risks: risksCount?.cnt ?? 0,
      teamSize: teamCount?.cnt ?? 0,
    })
  );
});

export default router;
