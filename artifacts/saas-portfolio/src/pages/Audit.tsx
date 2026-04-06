import { useListAuditLogs } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { FileClock } from "lucide-react";

const ACTION_COLORS: Record<string, string> = {
  create: "bg-emerald-50 text-emerald-600 border-emerald-200",
  update: "bg-blue-50 text-blue-600 border-blue-200",
  delete: "bg-red-50 text-red-600 border-red-200",
  read: "bg-gray-50 text-gray-500 border-gray-200",
};

export default function Audit() {
  const { data: logs, isLoading } = useListAuditLogs({ limit: 100 });

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Audit Log</h1>
        <p className="text-muted-foreground text-sm mt-1">Full history of all actions performed in the system</p>
      </div>

      {isLoading ? (
        <div className="space-y-2">{[...Array(8)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
      ) : logs && logs.length > 0 ? (
        <Card className="border-card-border">
          <div className="divide-y divide-border">
            {logs.map((log) => (
              <div key={log.id} className="flex items-center gap-4 px-4 py-3 hover:bg-muted/20 transition-colors">
                <div className="shrink-0">
                  <FileClock className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${ACTION_COLORS[log.action.toLowerCase()] ?? "bg-gray-50 text-gray-600 border-gray-200"}`}>
                      {log.action}
                    </span>
                    <span className="text-sm font-medium">{log.entity}</span>
                    {log.entityId && <span className="text-xs text-muted-foreground">#{log.entityId}</span>}
                    {log.details && <span className="text-xs text-muted-foreground truncate">{log.details}</span>}
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5 flex gap-2">
                    {log.userName && <span>by {log.userName}</span>}
                    {log.ipAddress && <><span>·</span><span>{log.ipAddress}</span></>}
                  </div>
                </div>
                <div className="text-xs text-muted-foreground shrink-0">
                  {new Date(log.createdAt).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </Card>
      ) : (
        <Card className="border-card-border">
          <CardContent className="py-16 text-center">
            <FileClock className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
            <div className="text-muted-foreground">No audit logs yet.</div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
