import { Router } from "express";
import { eq, desc } from "drizzle-orm";
import { db, notificationsTable } from "@workspace/db";
import {
  ListNotificationsQueryParams,
  ListNotificationsResponse,
  MarkNotificationReadParams,
  MarkNotificationReadResponse,
  MarkAllNotificationsReadResponse,
} from "@workspace/api-zod";

const router = Router();

router.get("/notifications", async (req, res): Promise<void> => {
  const query = ListNotificationsQueryParams.safeParse(req.query);

  let rows = await db
    .select()
    .from(notificationsTable)
    .orderBy(desc(notificationsTable.createdAt))
    .limit(100);

  if (query.success && query.data.unreadOnly) {
    rows = rows.filter((r) => !r.read);
  }

  const formatted = rows.map((r) => ({
    ...r,
    createdAt: r.createdAt.toISOString(),
  }));

  res.json(ListNotificationsResponse.parse(formatted));
});

router.post("/notifications", async (req, res): Promise<void> => {
  const { title, message, type, read, relatedEntity, relatedEntityId } = req.body;
  if (!title || !message || !type) {
    res.status(400).json({ error: "title, message, and type are required" });
    return;
  }

  const [notification] = await db
    .insert(notificationsTable)
    .values({ title, message, type, read: read ?? false, relatedEntity: relatedEntity ?? null, relatedEntityId: relatedEntityId ?? null })
    .returning();

  res.status(201).json({ ...notification, createdAt: notification.createdAt.toISOString() });
});

// IMPORTANT: /read-all must be BEFORE /:id/read to avoid param conflict
router.patch("/notifications/read-all", async (_req, res): Promise<void> => {
  const result = await db
    .update(notificationsTable)
    .set({ read: true })
    .where(eq(notificationsTable.read, false))
    .returning();

  res.json(MarkAllNotificationsReadResponse.parse({ affected: result.length }));
});

router.patch("/notifications/:id/read", async (req, res): Promise<void> => {
  const params = MarkNotificationReadParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [notification] = await db
    .update(notificationsTable)
    .set({ read: true })
    .where(eq(notificationsTable.id, params.data.id))
    .returning();

  if (!notification) {
    res.status(404).json({ error: "Notification not found" });
    return;
  }

  res.json(
    MarkNotificationReadResponse.parse({
      ...notification,
      createdAt: notification.createdAt.toISOString(),
    })
  );
});

export default router;
