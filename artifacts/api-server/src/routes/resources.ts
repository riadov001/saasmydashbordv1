import { Router } from "express";
import { eq, and, sql } from "drizzle-orm";
import { db, resourcesTable, allocationsTable, appsTable } from "@workspace/db";
import {
  ListResourcesResponse,
  CreateResourceBody,
  UpdateResourceParams,
  UpdateResourceBody,
  UpdateResourceResponse,
  DeleteResourceParams,
  ListAllocationsQueryParams,
  ListAllocationsResponse,
  CreateAllocationBody,
  UpdateAllocationParams,
  UpdateAllocationBody,
  UpdateAllocationResponse,
  DeleteAllocationParams,
  GetCapacityOverviewResponse,
} from "@workspace/api-zod";

const router = Router();

// ── Resources ────────────────────────────────────────────────────────────────

router.get("/resources", async (_req, res): Promise<void> => {
  const rows = await db.select().from(resourcesTable).orderBy(resourcesTable.name);
  const formatted = rows.map((r) => ({
    ...r,
    hourlyRate: r.hourlyRate ? Number(r.hourlyRate) : null,
    createdAt: r.createdAt.toISOString(),
  }));
  res.json(ListResourcesResponse.parse(formatted));
});

router.post("/resources", async (req, res): Promise<void> => {
  const parsed = CreateResourceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [resource] = await db.insert(resourcesTable).values(parsed.data).returning();
  res.status(201).json({
    ...resource,
    hourlyRate: resource.hourlyRate ? Number(resource.hourlyRate) : null,
    createdAt: resource.createdAt.toISOString(),
  });
});

router.patch("/resources/:id", async (req, res): Promise<void> => {
  const params = UpdateResourceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = UpdateResourceBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const updates: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(body.data)) {
    if (v !== null && v !== undefined) updates[k] = v;
  }

  const [resource] = await db
    .update(resourcesTable)
    .set(updates)
    .where(eq(resourcesTable.id, params.data.id))
    .returning();

  if (!resource) {
    res.status(404).json({ error: "Resource not found" });
    return;
  }

  res.json(
    UpdateResourceResponse.parse({
      ...resource,
      hourlyRate: resource.hourlyRate ? Number(resource.hourlyRate) : null,
      createdAt: resource.createdAt.toISOString(),
    })
  );
});

router.delete("/resources/:id", async (req, res): Promise<void> => {
  const params = DeleteResourceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [r] = await db.delete(resourcesTable).where(eq(resourcesTable.id, params.data.id)).returning();
  if (!r) {
    res.status(404).json({ error: "Resource not found" });
    return;
  }

  res.sendStatus(204);
});

// ── Allocations ───────────────────────────────────────────────────────────────

router.get("/resources/allocations", async (req, res): Promise<void> => {
  const query = ListAllocationsQueryParams.safeParse(req.query);
  const conditions = [];
  if (query.success) {
    if (query.data.appId) conditions.push(eq(allocationsTable.appId, query.data.appId));
    if (query.data.resourceId) conditions.push(eq(allocationsTable.resourceId, query.data.resourceId));
  }

  const rows = await db
    .select({
      id: allocationsTable.id,
      resourceId: allocationsTable.resourceId,
      resourceName: resourcesTable.name,
      appId: allocationsTable.appId,
      appName: appsTable.name,
      allocationPercent: allocationsTable.allocationPercent,
      startDate: allocationsTable.startDate,
      endDate: allocationsTable.endDate,
      role: allocationsTable.role,
      createdAt: allocationsTable.createdAt,
    })
    .from(allocationsTable)
    .leftJoin(resourcesTable, eq(allocationsTable.resourceId, resourcesTable.id))
    .leftJoin(appsTable, eq(allocationsTable.appId, appsTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined);

  const formatted = rows.map((r) => ({
    ...r,
    resourceName: r.resourceName ?? "",
    appName: r.appName ?? "",
    createdAt: r.createdAt.toISOString(),
  }));

  res.json(ListAllocationsResponse.parse(formatted));
});

router.post("/resources/allocations", async (req, res): Promise<void> => {
  const parsed = CreateAllocationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [allocation] = await db.insert(allocationsTable).values(parsed.data).returning();

  const [resource] = await db
    .select({ name: resourcesTable.name })
    .from(resourcesTable)
    .where(eq(resourcesTable.id, allocation.resourceId));

  const [app] = await db
    .select({ name: appsTable.name })
    .from(appsTable)
    .where(eq(appsTable.id, allocation.appId));

  res.status(201).json({
    ...allocation,
    resourceName: resource?.name ?? "",
    appName: app?.name ?? "",
    createdAt: allocation.createdAt.toISOString(),
  });
});

router.patch("/resources/allocations/:id", async (req, res): Promise<void> => {
  const params = UpdateAllocationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = UpdateAllocationBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const updates: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(body.data)) {
    if (v !== null && v !== undefined) updates[k] = v;
  }

  const [allocation] = await db
    .update(allocationsTable)
    .set(updates)
    .where(eq(allocationsTable.id, params.data.id))
    .returning();

  if (!allocation) {
    res.status(404).json({ error: "Allocation not found" });
    return;
  }

  const [resource] = await db
    .select({ name: resourcesTable.name })
    .from(resourcesTable)
    .where(eq(resourcesTable.id, allocation.resourceId));

  const [app] = await db
    .select({ name: appsTable.name })
    .from(appsTable)
    .where(eq(appsTable.id, allocation.appId));

  res.json(
    UpdateAllocationResponse.parse({
      ...allocation,
      resourceName: resource?.name ?? "",
      appName: app?.name ?? "",
      createdAt: allocation.createdAt.toISOString(),
    })
  );
});

router.delete("/resources/allocations/:id", async (req, res): Promise<void> => {
  const params = DeleteAllocationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [a] = await db.delete(allocationsTable).where(eq(allocationsTable.id, params.data.id)).returning();
  if (!a) {
    res.status(404).json({ error: "Allocation not found" });
    return;
  }

  res.sendStatus(204);
});

router.get("/resources/capacity", async (_req, res): Promise<void> => {
  const resources = await db.select().from(resourcesTable);

  const capacity = await Promise.all(
    resources.map(async (r) => {
      const allocs = await db
        .select({
          allocationPercent: allocationsTable.allocationPercent,
          appName: appsTable.name,
        })
        .from(allocationsTable)
        .leftJoin(appsTable, eq(allocationsTable.appId, appsTable.id))
        .where(eq(allocationsTable.resourceId, r.id));

      const totalAllocated = allocs.reduce((sum, a) => sum + a.allocationPercent, 0);
      const available = Math.max(0, r.availabilityPercent - totalAllocated);
      const apps = allocs.map((a) => a.appName ?? "").filter(Boolean);

      return {
        resourceId: r.id,
        resourceName: r.name,
        role: r.role,
        totalAllocated,
        available,
        apps,
      };
    })
  );

  res.json(GetCapacityOverviewResponse.parse(capacity));
});

export default router;
