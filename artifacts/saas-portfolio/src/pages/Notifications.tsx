import { useQueryClient } from "@tanstack/react-query";
import { useListNotifications, useMarkNotificationRead, useMarkAllNotificationsRead, getListNotificationsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Bell, CheckCheck } from "lucide-react";

const TYPE_COLORS: Record<string, string> = {
  alert: "bg-red-50 text-red-600",
  task: "bg-blue-50 text-blue-600",
  budget: "bg-amber-50 text-amber-600",
  risk: "bg-orange-50 text-orange-600",
  system: "bg-gray-50 text-gray-600",
};

export default function Notifications() {
  const queryClient = useQueryClient();
  const { data: notifications, isLoading } = useListNotifications();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  const unreadCount = notifications?.filter((n) => !n.read).length ?? 0;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {unreadCount > 0 ? `${unreadCount} unread notification${unreadCount !== 1 ? "s" : ""}` : "All notifications read"}
          </p>
        </div>
        {unreadCount > 0 && (
          <Button variant="outline" size="sm" onClick={() => markAllRead.mutate({}, { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListNotificationsQueryKey() }) })}>
            <CheckCheck className="h-4 w-4 mr-2" /> Mark all read
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-2">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
      ) : notifications && notifications.length > 0 ? (
        <Card className="border-card-border">
          <div className="divide-y divide-border">
            {notifications.map((n) => (
              <div key={n.id} className={`flex items-start justify-between px-4 py-3 gap-3 transition-colors ${!n.read ? "bg-primary/5" : ""}`}>
                <div className="flex items-start gap-3 min-w-0">
                  <div className={`mt-0.5 p-1.5 rounded-full ${TYPE_COLORS[n.type] ?? "bg-gray-50 text-gray-600"}`}>
                    <Bell className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0">
                    <div className={`text-sm font-medium ${!n.read ? "text-foreground" : "text-foreground/70"}`}>{n.title}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">{n.message}</div>
                    <div className="text-xs text-muted-foreground mt-1">{new Date(n.createdAt).toLocaleString()}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant="outline" className="text-xs">{n.type}</Badge>
                  {!n.read && (
                    <button
                      className="text-xs text-primary hover:underline"
                      onClick={() => markRead.mutate({ id: n.id }, { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListNotificationsQueryKey() }) })}
                    >
                      Mark read
                    </button>
                  )}
                  {n.read && <div className="w-2 h-2 rounded-full bg-muted" />}
                  {!n.read && <div className="w-2 h-2 rounded-full bg-primary" />}
                </div>
              </div>
            ))}
          </div>
        </Card>
      ) : (
        <Card className="border-card-border">
          <CardContent className="py-16 text-center">
            <Bell className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
            <div className="text-muted-foreground">No notifications</div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
