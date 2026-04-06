import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { 
  LayoutDashboard, 
  AppWindow, 
  ListTodo, 
  Wallet, 
  Users, 
  Activity, 
  ShieldAlert, 
  Bell, 
  UserCircle, 
  FileClock 
} from "lucide-react";

const navigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Applications", href: "/apps", icon: AppWindow },
  { name: "Tasks", href: "/tasks", icon: ListTodo },
  { name: "Finance", href: "/finance", icon: Wallet },
  { name: "Resources", href: "/resources", icon: Users },
  { name: "Monitoring", href: "/monitoring", icon: Activity },
  { name: "Risks", href: "/risks", icon: ShieldAlert },
  { name: "Notifications", href: "/notifications", icon: Bell },
  { name: "Users", href: "/users", icon: UserCircle },
  { name: "Audit Log", href: "/audit", icon: FileClock },
];

export function Sidebar() {
  const [location] = useLocation();

  return (
    <div className="flex h-full w-64 flex-col bg-sidebar border-r border-sidebar-border">
      <div className="flex h-16 shrink-0 items-center px-6 border-b border-sidebar-border">
        <h1 className="text-lg font-semibold text-sidebar-foreground tracking-tight">SaaS Portfolio</h1>
      </div>
      <div className="flex flex-1 flex-col overflow-y-auto py-4">
        <nav className="flex-1 space-y-1 px-3">
          {navigation.map((item) => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  isActive
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground",
                  "group flex items-center rounded-md px-3 py-2 text-sm font-medium transition-colors"
                )}
              >
                <item.icon
                  className={cn(
                    isActive ? "text-sidebar-accent-foreground" : "text-sidebar-foreground/50 group-hover:text-sidebar-foreground",
                    "mr-3 h-5 w-5 shrink-0 transition-colors"
                  )}
                  aria-hidden="true"
                />
                {item.name}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}