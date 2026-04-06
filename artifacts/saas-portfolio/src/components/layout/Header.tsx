import { useState } from "react";
import { Bell, BellRing, Shield, Crown, CheckCheck } from "lucide-react";
import { useAuth, getRoleLabel, type UserRole } from "../../contexts/AuthContext";
import { usePushNotifications } from "../../hooks/usePushNotifications";
import { useListNotifications, useMarkAllNotificationsRead } from "@workspace/api-client-react";

function RoleBadge({ role }: { role: UserRole }) {
  const configs: Record<UserRole, { color: string; icon: React.ElementType | null }> = {
    root_admin: { color: "bg-red-100 text-red-700", icon: Crown },
    super_admin: { color: "bg-purple-100 text-purple-700", icon: Shield },
    admin: { color: "bg-blue-100 text-blue-700", icon: null },
    developer: { color: "bg-green-100 text-green-700", icon: null },
    viewer: { color: "bg-gray-100 text-gray-600", icon: null },
  };
  const { color, icon: Icon } = configs[role];
  return (
    <span className={`hidden sm:inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${color}`}>
      {Icon && <Icon className="w-3 h-3" />}
      {getRoleLabel(role)}
    </span>
  );
}

interface HeaderProps {
  title?: string;
}

export default function Header({ title }: HeaderProps) {
  const { user } = useAuth();
  const { enabled, requestPermission, sendLocalNotification } = usePushNotifications();
  const [notifOpen, setNotifOpen] = useState(false);
  const { data: notifications } = useListNotifications({ status: "unread", limit: 10 });
  const markAll = useMarkAllNotificationsRead();

  const unreadCount = notifications?.length ?? 0;

  async function handleEnableNotifications() {
    await requestPermission();
    sendLocalNotification(
      "Notifications activées ✓",
      "Vous recevrez les alertes de supervision en temps réel.",
      "/notifications"
    );
  }

  function handleMarkAllRead() {
    markAll.mutate({});
    setNotifOpen(false);
  }

  return (
    <div className="sticky top-0 z-20 bg-white/80 backdrop-blur-md border-b border-slate-200/80 px-4 py-3 flex items-center justify-between gap-4">
      {/* Title (hidden on mobile as sidebar shows it) */}
      {title && (
        <h1 className="hidden md:block text-lg font-bold text-slate-800 truncate">{title}</h1>
      )}
      <div className="flex-1" />

      <div className="flex items-center gap-3">
        {/* Push notification toggle */}
        {!enabled && (
          <button
            onClick={handleEnableNotifications}
            className="hidden sm:flex items-center gap-1.5 text-xs font-medium text-amber-600 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-full hover:bg-amber-100 transition-colors"
          >
            <BellRing className="w-3.5 h-3.5" />
            Activer les notifications
          </button>
        )}

        {/* Notification bell */}
        <div className="relative">
          <button
            onClick={() => setNotifOpen(v => !v)}
            className="relative w-9 h-9 flex items-center justify-center rounded-xl hover:bg-slate-100 transition-colors"
          >
            <Bell className="w-5 h-5 text-slate-600" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          {/* Notification dropdown */}
          {notifOpen && (
            <div className="absolute right-0 top-11 w-80 bg-white rounded-2xl border border-slate-200 shadow-xl z-50 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                <span className="font-semibold text-sm text-slate-800">Notifications</span>
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    className="text-xs text-blue-600 hover:text-blue-700 flex items-center gap-1 font-medium"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    Tout marquer lu
                  </button>
                )}
              </div>
              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                {notifications && notifications.length > 0 ? (
                  notifications.map(n => (
                    <div key={n.id} className="px-4 py-3 hover:bg-slate-50 transition-colors">
                      <p className="text-sm font-medium text-slate-800 leading-tight">{n.title}</p>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">{n.message}</p>
                      <span className={`mt-1.5 inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                        n.type === "alert" ? "bg-red-100 text-red-600" :
                        n.type === "warning" ? "bg-amber-100 text-amber-600" :
                        "bg-blue-100 text-blue-600"
                      }`}>
                        {n.type}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="py-10 text-center">
                    <Bell className="w-8 h-8 text-slate-200 mx-auto mb-2" />
                    <p className="text-sm text-slate-400">Aucune nouvelle notification</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* User pill */}
        {user && (
          <div className="flex items-center gap-2.5">
            <RoleBadge role={user.role} />
            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0">
              {user.name.charAt(0).toUpperCase()}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
