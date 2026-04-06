import { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  LayoutDashboard, AppWindow, ListTodo, DollarSign, Users, Activity,
  AlertTriangle, Bell, UserCog, ClipboardList, Menu, X, LogOut,
  ChevronRight, Shield, Crown, Settings2,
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
  { href: "/email-settings", label: "Email & Notifications", icon: Settings2, minRole: "super_admin" },
];

function RolePill({ role }: { role: UserRole }) {
  const colors: Record<UserRole, string> = {
    root_admin: "bg-red-600/30 text-red-300",
    super_admin: "bg-red-900/40 text-red-400",
    admin: "bg-neutral-700 text-neutral-300",
    developer: "bg-neutral-800 text-neutral-400",
    viewer: "bg-neutral-800 text-neutral-500",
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
    <div className="flex flex-col h-full bg-[#0a0a0a] text-white border-r border-[#1a1a1a]">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-[#1a1a1a]">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-red-600 rounded-lg flex items-center justify-center shadow-lg shadow-red-900/40">
            <LayoutDashboard className="w-4 h-4 text-white" />
          </div>
          <div>
            <span className="font-bold text-white text-sm block tracking-wide">MyDashboard</span>
            <span className="text-[10px] text-neutral-500">MyToolsGroup Platform</span>
          </div>
        </div>
        {onClose && (
          <button onClick={onClose} className="text-neutral-500 hover:text-white p-1 rounded-lg hover:bg-neutral-800 lg:hidden">
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* User info */}
      {user && (
        <div className="px-3 py-3">
          <div className="px-3 py-2.5 bg-neutral-900 rounded-xl border border-[#1a1a1a] flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-red-600 to-red-900 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 shadow shadow-red-900/40">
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
      <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto py-1">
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
                  ? "bg-red-600 text-white shadow-lg shadow-red-900/30"
                  : "text-neutral-400 hover:text-white hover:bg-neutral-800/80"
              }`}
            >
              <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? "text-white" : "text-neutral-600 group-hover:text-neutral-300"}`} />
              <span className="flex-1 truncate">{item.label}</span>
              {isActive && <ChevronRight className="w-3 h-3 text-white/50" />}
            </Link>
          );
        })}
      </nav>

      {/* Logout */}
      <div className="px-3 pb-4 pt-2 border-t border-[#1a1a1a]">
        <button
          onClick={() => logout()}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-neutral-500 hover:text-red-400 hover:bg-red-600/10 transition-all"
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
        className="fixed top-4 left-4 z-40 lg:hidden w-10 h-10 bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl flex items-center justify-center text-white shadow-lg"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden" onClick={() => setMobileOpen(false)} />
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
