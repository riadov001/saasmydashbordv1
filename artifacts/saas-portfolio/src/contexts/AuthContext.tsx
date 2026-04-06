import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { setAuthTokenGetter, setBaseUrl } from "@workspace/api-client-react";

export type UserRole = "root_admin" | "super_admin" | "admin" | "developer" | "viewer";

export interface AuthUser {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  appIds: number[];
  department?: string;
  avatar?: string;
  lastLogin?: string;
}

interface AuthState {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  hasRole: (minRole: UserRole) => boolean;
  canAccess: (appId?: number) => boolean;
}

const ROLE_HIERARCHY: Record<UserRole, number> = {
  root_admin: 100,
  super_admin: 80,
  admin: 60,
  developer: 40,
  viewer: 20,
};

const API_BASE = import.meta.env.BASE_URL.replace(/\/$/, "").replace("/saas-portfolio", "") || "";

// Configure API client base URL and token getter
setBaseUrl(API_BASE);
setAuthTokenGetter(() => localStorage.getItem("saas_token"));

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMe();
  }, []);

  async function fetchMe() {
    try {
      const token = localStorage.getItem("saas_token");
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;
      const res = await fetch(`${API_BASE}/api/auth/me`, { credentials: "include", headers });
      if (res.ok) {
        const data = await res.json();
        setUser(data);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }

  async function login(email: string, password: string) {
    const res = await fetch(`${API_BASE}/api/auth/login`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: "Login failed" }));
      throw new Error(err.error || "Login failed");
    }

    const data = await res.json();
    if (data.token) localStorage.setItem("saas_token", data.token);
    setUser(data.user);
  }

  async function logout() {
    await fetch(`${API_BASE}/api/auth/logout`, { method: "POST", credentials: "include" });
    localStorage.removeItem("saas_token");
    setUser(null);
  }

  function hasRole(minRole: UserRole): boolean {
    if (!user) return false;
    return ROLE_HIERARCHY[user.role] >= ROLE_HIERARCHY[minRole];
  }

  function canAccess(appId?: number): boolean {
    if (!user) return false;
    if (user.role === "root_admin" || user.role === "super_admin") return true;
    if (!appId) return true;
    return user.appIds.includes(appId);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, hasRole, canAccess }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

export function getRoleBadgeColor(role: UserRole): string {
  switch (role) {
    case "root_admin": return "bg-red-100 text-red-700 border-red-200";
    case "super_admin": return "bg-purple-100 text-purple-700 border-purple-200";
    case "admin": return "bg-blue-100 text-blue-700 border-blue-200";
    case "developer": return "bg-green-100 text-green-700 border-green-200";
    case "viewer": return "bg-gray-100 text-gray-600 border-gray-200";
  }
}

export function getRoleLabel(role: UserRole): string {
  switch (role) {
    case "root_admin": return "Root Admin";
    case "super_admin": return "Super Admin";
    case "admin": return "Admin";
    case "developer": return "Developer";
    case "viewer": return "Viewer";
  }
}
