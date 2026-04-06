import { Router } from "express";
import { eq, and } from "drizzle-orm";
import { db, risksTable, appsTable } from "@workspace/db";
import {
  ListRisksQueryParams,
  ListRisksResponse,
  CreateRiskBody,
  UpdateRiskParams,
  UpdateRiskBody,
  UpdateRiskResponse,
  DeleteRiskParams,
  GetRiskMatrixResponse,
} from "@workspace/api-zod";

const router = Router();

router.get("/risks", async (req, res): Promise<void> => {
  const query = ListRisksQueryParams.safeParse(req.query);
  const conditions = [];
  if (query.success) {
    if (query.data.appId) conditions.push(eq(risksTable.appId, query.data.appId));
    if (query.data.severity) conditions.push(eq(risksTable.severity, query.data.severity));
  }

  const rows = await db
    .select({
      id: risksTable.id,
      appId: risksTable.appId,
      appName: appsTable.name,
      title: risksTable.title,
      description: risksTable.description,
      category: risksTable.category,
      severity: risksTable.severity,
      probability: risksTable.probability,
      impact: risksTable.impact,
      status: risksTable.status,
      mitigation: risksTable.mitigation,
      owner: risksTable.owner,
      createdAt: risksTable.createdAt,
      updatedAt: risksTable.updatedAt,
    })
    .from(risksTable)
    .leftJoin(appsTable, eq(risksTable.appId, appsTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined);

  const formatted = rows.map((r) => ({
    ...r,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  }));

  res.json(ListRisksResponse.parse(formatted));
});

router.post("/risks", async (req, res): Promise<void> => {
  const parsed = CreateRiskBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [risk] = await db.insert(risksTable).values(parsed.data).returning();

  const app = risk.appId
    ? await db.select({ name: appsTable.name }).from(appsTable).where(eq(appsTable.id, risk.appId))
    : [];

  res.status(201).json({
    ...risk,
    appName: app[0]?.name ?? null,
    createdAt: risk.createdAt.toISOString(),
    updatedAt: risk.updatedAt.toISOString(),
  });
});

router.patch("/risks/:id", async (req, res): Promise<void> => {
  const params = UpdateRiskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = UpdateRiskBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const updates: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(body.data)) {
    if (v !== null && v !== undefined) updates[k] = v;
  }

  const [risk] = await db
    .update(risksTable)
    .set(updates)
    .where(eq(risksTable.id, params.data.id))
    .returning();

  if (!risk) {
    res.status(404).json({ error: "Risk not found" });
    return;
  }

  const app = risk.appId
    ? await db.select({ name: appsTable.name }).from(appsTable).where(eq(appsTable.id, risk.appId))
    : [];

  res.json(
    UpdateRiskResponse.parse({
      ...risk,
      appName: app[0]?.name ?? null,
      createdAt: risk.createdAt.toISOString(),
      updatedAt: risk.updatedAt.toISOString(),
    })
  );
});

router.delete("/risks/:id", async (req, res): Promise<void> => {
  const params = DeleteRiskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [r] = await db.delete(risksTable).where(eq(risksTable.id, params.data.id)).returning();
  if (!r) {
    res.status(404).json({ error: "Risk not found" });
    return;
  }

  res.sendStatus(204);
});

router.get("/risks/matrix", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      riskId: risksTable.id,
      title: risksTable.title,
      probability: risksTable.probability,
      impact: risksTable.impact,
      severity: risksTable.severity,
      appName: appsTable.name,
    })
    .from(risksTable)
    .leftJoin(appsTable, eq(risksTable.appId, appsTable.id));

  res.json(GetRiskMatrixResponse.parse(rows));
});

export default router;
