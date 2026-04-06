import { Router } from "express";
import { eq, desc } from "drizzle-orm";
import { db, auditLogsTable, usersTable } from "@workspace/db";
import { ListAuditLogsQueryParams, ListAuditLogsResponse } from "@workspace/api-zod";

const router = Router();

router.get("/audit", async (req, res): Promise<void> => {
  const query = ListAuditLogsQueryParams.safeParse(req.query);
  const limit = (query.success && query.data.limit) ? query.data.limit : 100;

  let rows = await db
    .select({
      id: auditLogsTable.id,
      userId: auditLogsTable.userId,
      userName: usersTable.name,
      action: auditLogsTable.action,
      entity: auditLogsTable.entity,
      entityId: auditLogsTable.entityId,
      details: auditLogsTable.details,
      ipAddress: auditLogsTable.ipAddress,
      createdAt: auditLogsTable.createdAt,
    })
    .from(auditLogsTable)
    .leftJoin(usersTable, eq(auditLogsTable.userId, usersTable.id))
    .orderBy(desc(auditLogsTable.createdAt))
    .limit(limit);

  if (query.success) {
    if (query.data.userId) {
      rows = rows.filter((r) => r.userId === query.data.userId);
    }
    if (query.data.entity) {
      rows = rows.filter((r) => r.entity === query.data.entity);
    }
  }

  const formatted = rows.map((r) => ({
    ...r,
    createdAt: r.createdAt.toISOString(),
  }));

  res.json(ListAuditLogsResponse.parse(formatted));
});

export default router;
