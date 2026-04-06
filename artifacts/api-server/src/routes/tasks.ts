import { Router } from "express";
import { eq, and } from "drizzle-orm";
import { db, tasksTable, appsTable, usersTable } from "@workspace/db";
import {
  ListTasksQueryParams,
  ListTasksResponse,
  CreateTaskBody,
  GetTaskParams,
  GetTaskResponse,
  UpdateTaskParams,
  UpdateTaskBody,
  UpdateTaskResponse,
  DeleteTaskParams,
  GetGanttDataQueryParams,
  GetGanttDataResponse,
} from "@workspace/api-zod";

const router = Router();

function formatTask(row: {
  id: number;
  title: string;
  description: string | null;
  appId: number | null;
  appName: string | null;
  assigneeId: number | null;
  assigneeName: string | null;
  status: string;
  priority: string;
  startDate: string | null;
  dueDate: string | null;
  completedAt: Date | null;
  estimatedHours: string | null;
  loggedHours: string | null;
  dependsOn: string | null;
  tags: string | null;
  createdAt: Date;
  updatedAt: Date;
}) {
  let dependsOn: number[] = [];
  try {
    dependsOn = JSON.parse(row.dependsOn ?? "[]");
  } catch {
    dependsOn = [];
  }
  return {
    ...row,
    estimatedHours: row.estimatedHours ? Number(row.estimatedHours) : null,
    loggedHours: row.loggedHours ? Number(row.loggedHours) : null,
    dependsOn,
    completedAt: row.completedAt ? row.completedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

const taskSelect = {
  id: tasksTable.id,
  title: tasksTable.title,
  description: tasksTable.description,
  appId: tasksTable.appId,
  appName: appsTable.name,
  assigneeId: tasksTable.assigneeId,
  assigneeName: usersTable.name,
  status: tasksTable.status,
  priority: tasksTable.priority,
  startDate: tasksTable.startDate,
  dueDate: tasksTable.dueDate,
  completedAt: tasksTable.completedAt,
  estimatedHours: tasksTable.estimatedHours,
  loggedHours: tasksTable.loggedHours,
  dependsOn: tasksTable.dependsOn,
  tags: tasksTable.tags,
  createdAt: tasksTable.createdAt,
  updatedAt: tasksTable.updatedAt,
};

router.get("/tasks", async (req, res): Promise<void> => {
  const query = ListTasksQueryParams.safeParse(req.query);
  const conditions = [];
  if (query.success) {
    if (query.data.appId) conditions.push(eq(tasksTable.appId, query.data.appId));
    if (query.data.status) conditions.push(eq(tasksTable.status, query.data.status));
    if (query.data.assigneeId) conditions.push(eq(tasksTable.assigneeId, query.data.assigneeId));
  }

  const rows = await db
    .select(taskSelect)
    .from(tasksTable)
    .leftJoin(appsTable, eq(tasksTable.appId, appsTable.id))
    .leftJoin(usersTable, eq(tasksTable.assigneeId, usersTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined);

  res.json(ListTasksResponse.parse(rows.map(formatTask)));
});

router.post("/tasks", async (req, res): Promise<void> => {
  const parsed = CreateTaskBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { dependsOn, ...rest } = parsed.data;
  const [task] = await db
    .insert(tasksTable)
    .values({ ...rest, dependsOn: JSON.stringify(dependsOn ?? []) })
    .returning();

  const [row] = await db
    .select(taskSelect)
    .from(tasksTable)
    .leftJoin(appsTable, eq(tasksTable.appId, appsTable.id))
    .leftJoin(usersTable, eq(tasksTable.assigneeId, usersTable.id))
    .where(eq(tasksTable.id, task.id));

  res.status(201).json(GetTaskResponse.parse(formatTask(row)));
});

router.get("/tasks/gantt", async (req, res): Promise<void> => {
  const query = GetGanttDataQueryParams.safeParse(req.query);
  const conditions = [];
  if (query.success && query.data.appId) {
    conditions.push(eq(tasksTable.appId, query.data.appId));
  }

  const rows = await db
    .select(taskSelect)
    .from(tasksTable)
    .leftJoin(appsTable, eq(tasksTable.appId, appsTable.id))
    .leftJoin(usersTable, eq(tasksTable.assigneeId, usersTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined);

  const tasks = rows.map((r) => {
    let dependsOn: number[] = [];
    try { dependsOn = JSON.parse(r.dependsOn ?? "[]"); } catch { dependsOn = []; }
    const total = r.estimatedHours ? Number(r.estimatedHours) : 0;
    const logged = r.loggedHours ? Number(r.loggedHours) : 0;
    const progress = total > 0 ? Math.min(100, (logged / total) * 100) : r.status === "done" ? 100 : 0;
    return {
      id: r.id,
      title: r.title,
      appName: r.appName,
      assigneeName: r.assigneeName,
      status: r.status,
      priority: r.priority,
      startDate: r.startDate,
      dueDate: r.dueDate,
      progress,
      dependsOn,
    };
  });

  const dependencies: { fromId: number; toId: number }[] = [];
  for (const t of tasks) {
    for (const dep of t.dependsOn) {
      dependencies.push({ fromId: dep, toId: t.id });
    }
  }

  res.json(GetGanttDataResponse.parse({ tasks, dependencies }));
});

router.get("/tasks/:id", async (req, res): Promise<void> => {
  const params = GetTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [row] = await db
    .select(taskSelect)
    .from(tasksTable)
    .leftJoin(appsTable, eq(tasksTable.appId, appsTable.id))
    .leftJoin(usersTable, eq(tasksTable.assigneeId, usersTable.id))
    .where(eq(tasksTable.id, params.data.id));

  if (!row) {
    res.status(404).json({ error: "Task not found" });
    return;
  }

  res.json(GetTaskResponse.parse(formatTask(row)));
});

router.patch("/tasks/:id", async (req, res): Promise<void> => {
  const params = UpdateTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = UpdateTaskBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const { dependsOn, ...rest } = body.data;
  const updates: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rest)) {
    if (v !== null && v !== undefined) updates[k] = v;
  }
  if (dependsOn !== null && dependsOn !== undefined) {
    updates.dependsOn = JSON.stringify(dependsOn);
  }

  if (updates.status === "done" && !updates.completedAt) {
    updates.completedAt = new Date();
  }

  const [task] = await db
    .update(tasksTable)
    .set(updates)
    .where(eq(tasksTable.id, params.data.id))
    .returning();

  if (!task) {
    res.status(404).json({ error: "Task not found" });
    return;
  }

  const [row] = await db
    .select(taskSelect)
    .from(tasksTable)
    .leftJoin(appsTable, eq(tasksTable.appId, appsTable.id))
    .leftJoin(usersTable, eq(tasksTable.assigneeId, usersTable.id))
    .where(eq(tasksTable.id, task.id));

  res.json(UpdateTaskResponse.parse(formatTask(row)));
});

router.delete("/tasks/:id", async (req, res): Promise<void> => {
  const params = DeleteTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [task] = await db.delete(tasksTable).where(eq(tasksTable.id, params.data.id)).returning();
  if (!task) {
    res.status(404).json({ error: "Task not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
