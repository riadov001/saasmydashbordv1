import { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  LayoutDashboard, AppWindow, ListTodo, DollarSign, Users, Activity,
  AlertTriangle, Bell, UserCog, ClipboardList, Menu, X, LogOut,
  ChevronRight, Shield, Crown,
} from "lucide-react";
import { useAuth, getRoleLabel, type UserRole } from "../../contexts/AuthContext";

interface NavItem {
  href: string;
  label: string;
  icon: React.ElementType;
  minRole?: UserRole;
}

const ROLE_HIERARCHY: Record<UserRole, number> = {
  root_admin: 100, super_admin: 80, admin: 60, developer: 40, viewer: 20,
};

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/apps", label: "Applications", icon: AppWindow },
  { href: "/tasks", label: "Tâches / Kanban", icon: ListTodo },
  { href: "/finance", label: "Finance & ROI", icon: DollarSign, minRole: "admin" },
  { href: "/resources", label: "Ressources", icon: Users, minRole: "admin" },
  { href: "/monitoring", label: "Monitoring", icon: Activity },
  { href: "/risks", label: "Risques", icon: AlertTriangle, minRole: "admin" },
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/users", label: "Utilisateurs", icon: UserCog, minRole: "super_admin" },
  { href: "/audit", label: "Audit Log", icon: ClipboardList, minRole: "root_admin" },
];

function RolePill({ role }: { role: UserRole }) {
  const colors: Record<UserRole, string> = {
    root_admin: "bg-red-500/20 text-red-300",
    super_admin: "bg-purple-500/20 text-purple-300",
    admin: "bg-blue-500/20 text-blue-300",
    developer: "bg-green-500/20 text-green-300",
    viewer: "bg-slate-600 text-slate-300",
  };
  return (
    <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${colors[role]}`}>
      {role === "root_admin" && <Crown className="w-2.5 h-2.5" />}
      {role === "super_admin" && <Shield className="w-2.5 h-2.5" />}
      {getRoleLabel(role)}
    </span>
  );
}

function SidebarContent({ onClose }: { onClose?: () => void }) {
  const [location] = useLocation();
  const { user, logout } = useAuth();

  const visibleItems = NAV_ITEMS.filter(item =>
    !item.minRole || (user && ROLE_HIERARCHY[user.role] >= ROLE_HIERARCHY[item.minRole])
  );

  return (
    <div className="flex flex-col h-full bg-slate-900 text-white">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-slate-700/50">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <LayoutDashboard className="w-4 h-4 text-white" />
          </div>
          <div>
            <span className="font-bold text-white text-sm block">SaaS Portfolio</span>
            <span className="text-[10px] text-slate-500">Management Platform</span>
          </div>
        </div>
        {onClose && (
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-700 lg:hidden">
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* User info */}
      {user && (
        <div className="px-3 py-3">
          <div className="px-3 py-2.5 bg-slate-800/60 rounded-xl border border-slate-700/30 flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white truncate">{user.name}</p>
              <RolePill role={user.role} />
            </div>
          </div>
        </div>
      )}

      {/* Nav */}
      <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto">
        {visibleItems.map(item => {
          const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all group ${
                isActive
                  ? "bg-blue-600 text-white shadow-lg shadow-blue-600/20"
                  : "text-slate-400 hover:text-white hover:bg-slate-800"
              }`}
            >
              <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? "text-white" : "text-slate-500 group-hover:text-white"}`} />
              <span className="flex-1 truncate">{item.label}</span>
              {isActive && <ChevronRight className="w-3 h-3 text-white/50" />}
            </Link>
          );
        })}
      </nav>

      {/* Logout */}
      <div className="px-3 pb-4 pt-2 border-t border-slate-700/50">
        <button
          onClick={() => logout()}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-all"
        >
          <LogOut className="w-4 h-4" />
          Déconnexion
        </button>
      </div>
    </div>
  );
}

export function Sidebar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      {/* Mobile hamburger */}
      <button
        onClick={() => setMobileOpen(true)}
        className="fixed top-4 left-4 z-40 lg:hidden w-10 h-10 bg-slate-900 border border-slate-700 rounded-xl flex items-center justify-center text-white shadow-lg"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden" onClick={() => setMobileOpen(false)} />
      )}

      {/* Mobile drawer */}
      <div className={`fixed inset-y-0 left-0 z-50 w-72 transform transition-transform duration-300 lg:hidden ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <SidebarContent onClose={() => setMobileOpen(false)} />
      </div>

      {/* Desktop sidebar */}
      <div className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:z-30">
        <SidebarContent />
      </div>
    </>
  );
}