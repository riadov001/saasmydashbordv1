import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.SESSION_SECRET || "saas-portfolio-secret-2024";
const COOKIE_NAME = "saas_token";

export type UserRole = "root_admin" | "super_admin" | "admin" | "developer" | "viewer";

export interface AuthUser {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  appIds: number[];
}

const ROLE_HIERARCHY: Record<UserRole, number> = {
  root_admin: 100,
  super_admin: 80,
  admin: 60,
  developer: 40,
  viewer: 20,
};

export function signToken(user: AuthUser): string {
  return jwt.sign(user, JWT_SECRET, { expiresIn: "7d" });
}

export function verifyToken(token: string): AuthUser | null {
  try {
    return jwt.verify(token, JWT_SECRET) as AuthUser;
  } catch {
    return null;
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const token =
    req.cookies?.[COOKIE_NAME] ||
    req.headers.authorization?.replace("Bearer ", "");

  if (!token) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const user = verifyToken(token);
  if (!user) {
    res.status(401).json({ error: "Invalid or expired token" });
    return;
  }

  (req as AuthRequest).user = user;
  next();
}

export function requireRole(minRole: UserRole) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const user = (req as AuthRequest).user;
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    if (ROLE_HIERARCHY[user.role] < ROLE_HIERARCHY[minRole]) {
      res.status(403).json({ error: "Forbidden: insufficient permissions" });
      return;
    }

    next();
  };
}

export function requireAppAccess(req: Request, res: Response, next: NextFunction): void {
  const user = (req as AuthRequest).user;
  if (!user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  if (user.role === "root_admin" || user.role === "super_admin") {
    next();
    return;
  }

  const appId = parseInt(req.params.id || req.params.appId || req.query.appId as string || "0");
  if (appId && user.appIds.length > 0 && !user.appIds.includes(appId)) {
    res.status(403).json({ error: "Forbidden: no access to this application" });
    return;
  }

  next();
}

export type AuthRequest = Request & { user?: AuthUser };

export const COOKIE_NAME_EXPORT = COOKIE_NAME;
