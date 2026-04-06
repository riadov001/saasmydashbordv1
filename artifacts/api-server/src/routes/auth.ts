import { Router } from "express";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import { signToken, verifyToken, type AuthUser } from "../auth.js";

const router = Router();
const COOKIE_NAME = "saas_token";
const COOKIE_OPTS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: "/",
};

router.post("/auth/login", async (req, res): Promise<void> => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ error: "Email and password are required" });
    return;
  }

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, email.toLowerCase().trim()));

  if (!user || !user.active) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  if (!user.passwordHash) {
    res.status(401).json({ error: "Account not configured. Contact an administrator." });
    return;
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  await db
    .update(usersTable)
    .set({ lastLogin: new Date() })
    .where(eq(usersTable.id, user.id));

  let appIds: number[] = [];
  try {
    appIds = JSON.parse(user.appIds ?? "[]");
  } catch {
    appIds = [];
  }

  const authUser: AuthUser = {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role as AuthUser["role"],
    appIds,
  };

  const token = signToken(authUser);
  res.cookie(COOKIE_NAME, token, COOKIE_OPTS);
  res.json({ user: authUser, token });
});

router.get("/auth/me", async (req, res): Promise<void> => {
  const token =
    req.cookies?.[COOKIE_NAME] ||
    req.headers.authorization?.replace("Bearer ", "");

  if (!token) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const decoded = verifyToken(token);
  if (!decoded) {
    res.status(401).json({ error: "Invalid token" });
    return;
  }

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, decoded.id));

  if (!user || !user.active) {
    res.status(401).json({ error: "User not found or inactive" });
    return;
  }

  let appIds: number[] = [];
  try {
    appIds = JSON.parse(user.appIds ?? "[]");
  } catch {
    appIds = [];
  }

  res.json({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    appIds,
    department: user.department,
    avatar: user.avatar,
    lastLogin: user.lastLogin?.toISOString() ?? null,
  });
});

router.post("/auth/logout", (_req, res): void => {
  res.clearCookie(COOKIE_NAME, { path: "/" });
  res.json({ success: true });
});

// Root Admin only: seed / create a user with password
router.post("/auth/register", async (req, res): Promise<void> => {
  const { name, email, password, role, department, appIds } = req.body;
  if (!name || !email || !password || !role) {
    res.status(400).json({ error: "name, email, password, role are required" });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const [existing] = await db.select().from(usersTable).where(eq(usersTable.email, email));

  if (existing) {
    await db.update(usersTable).set({ passwordHash, role, appIds: JSON.stringify(appIds ?? []) }).where(eq(usersTable.id, existing.id));
    res.json({ success: true, id: existing.id });
    return;
  }

  const [user] = await db
    .insert(usersTable)
    .values({ name, email, role, department: department || null, passwordHash, appIds: JSON.stringify(appIds ?? []) })
    .returning();

  res.status(201).json({ success: true, id: user.id });
});

export default router;
