import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetMonitoringStatus, useListAlerts, useCreateAlert, useResolveAlert, useListMetrics, useListApps,
  getListAlertsQueryKey
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Plus, CheckCircle2, AlertTriangle, Activity } from "lucide-react";

const STATUS_BADGE: Record<string, { color: string; icon: React.ReactNode }> = {
  healthy: { color: "text-emerald-600 bg-emerald-50 border-emerald-200", icon: <CheckCircle2 className="h-3.5 w-3.5" /> },
  degraded: { color: "text-amber-600 bg-amber-50 border-amber-200", icon: <AlertTriangle className="h-3.5 w-3.5" /> },
  down: { color: "text-red-600 bg-red-50 border-red-200", icon: <AlertTriangle className="h-3.5 w-3.5" /> },
  unknown: { color: "text-gray-500 bg-gray-50 border-gray-200", icon: <Activity className="h-3.5 w-3.5" /> },
};

const SEVERITY_COLORS: Record<string, string> = {
  info: "bg-blue-50 text-blue-700 border-blue-200",
  warning: "bg-amber-50 text-amber-700 border-amber-200",
  critical: "bg-red-50 text-red-700 border-red-200",
};

export default function Monitoring() {
  const queryClient = useQueryClient();
  const [alertOpen, setAlertOpen] = useState(false);
  const [filterResolved, setFilterResolved] = useState<string>("unresolved");
  const [alertForm, setAlertForm] = useState({ appId: "", title: "", description: "", severity: "warning", type: "performance" });

  const { data: status, isLoading: loadingStatus } = useGetMonitoringStatus();
  const { data: alerts, isLoading: loadingAlerts } = useListAlerts({ resolved: filterResolved === "all" ? undefined : filterResolved === "resolved" });
  const { data: metrics } = useListMetrics();
  const { data: apps } = useListApps();
  const createAlert = useCreateAlert();
  const resolveAlert = useResolveAlert();

  // Group metrics by type for chart
  const uptimeMetrics = metrics?.filter((m) => m.metricType === "uptime").slice(-20) ?? [];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Technical Monitoring</h1>
          <p className="text-muted-foreground text-sm mt-1">System health, metrics, and alerts</p>
        </div>
        <Button onClick={() => setAlertOpen(true)} size="sm"><Plus className="h-4 w-4 mr-2" /> Create Alert</Button>
      </div>

      <Tabs defaultValue="status">
        <TabsList>
          <TabsTrigger value="status">System Status</TabsTrigger>
          <TabsTrigger value="alerts">Alerts</TabsTrigger>
          <TabsTrigger value="metrics">Metrics</TabsTrigger>
        </TabsList>

        {/* System Status */}
        <TabsContent value="status" className="mt-4">
          {loadingStatus ? <Skeleton className="h-64 w-full" /> : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {status && status.length > 0 ? status.map((s) => {
                const badge = STATUS_BADGE[s.status] ?? STATUS_BADGE.unknown;
                return (
                  <Card key={s.appId} className="border-card-border">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-semibold text-sm">{s.appName}</span>
                        <span className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border font-medium ${badge.color}`}>
                          {badge.icon}{s.status}
                        </span>
                      </div>
                      <div className="text-xs text-muted-foreground space-y-1">
                        {s.uptime !== null && (
                          <div className="flex justify-between">
                            <span>Uptime</span>
                            <span className="font-medium text-foreground">{s.uptime.toFixed(2)}%</span>
                          </div>
                        )}
                        <div className="flex justify-between">
                          <span>Active Alerts</span>
                          <span className={`font-medium ${s.activeAlerts > 0 ? "text-red-500" : "text-emerald-500"}`}>{s.activeAlerts}</span>
                        </div>
                        {s.lastChecked && (
                          <div className="flex justify-between">
                            <span>Last Checked</span>
                            <span className="font-medium text-foreground">{new Date(s.lastChecked).toLocaleDateString()}</span>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              }) : (
                <Card className="col-span-3 border-card-border">
                  <CardContent className="py-12 text-center text-muted-foreground text-sm">No apps to monitor yet.</CardContent>
                </Card>
              )}
            </div>
          )}
        </TabsContent>

        {/* Alerts */}
        <TabsContent value="alerts" className="mt-4 space-y-4">
          <div className="flex gap-3">
            <Select value={filterResolved} onValueChange={setFilterResolved}>
              <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="unresolved">Active</SelectItem>
                <SelectItem value="resolved">Resolved</SelectItem>
                <SelectItem value="all">All</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {loadingAlerts ? <Skeleton className="h-64 w-full" /> : (
            <Card className="border-card-border">
              <div className="divide-y divide-border">
                {alerts && alerts.length > 0 ? alerts.map((a) => (
                  <div key={a.id} className="flex items-center justify-between px-4 py-3 gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={`shrink-0 text-xs px-2 py-0.5 rounded-full border font-medium ${SEVERITY_COLORS[a.severity] ?? ""}`}>{a.severity}</span>
                      <div className="min-w-0">
                        <div className="text-sm font-medium truncate">{a.title}</div>
                        <div className="text-xs text-muted-foreground flex gap-2">
                          {a.appName && <span>{a.appName}</span>}
                          <span>· {a.type}</span>
                          <span>· {new Date(a.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>
                    {!a.resolved && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="shrink-0"
                        onClick={() => resolveAlert.mutate({ id: a.id }, { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListAlertsQueryKey() }) })}
                      >
                        Resolve
                      </Button>
                    )}
                    {a.resolved && <Badge variant="secondary">Resolved</Badge>}
                  </div>
                )) : (
                  <div className="py-12 text-center text-muted-foreground text-sm">No alerts found.</div>
                )}
              </div>
            </Card>
          )}
        </TabsContent>

        {/* Metrics */}
        <TabsContent value="metrics" className="mt-4">
          <Card className="border-card-border">
            <CardHeader className="pb-2"><CardTitle className="text-base font-semibold">Uptime Metrics</CardTitle></CardHeader>
            <CardContent>
              {uptimeMetrics.length > 0 ? (
                <ResponsiveContainer width="100%" height={260}>
                  <LineChart data={uptimeMetrics.map((m) => ({ name: new Date(m.recordedAt).toLocaleDateString(), value: Number(m.value), app: m.appName }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis domain={[90, 100]} tick={{ fontSize: 11 }} unit="%" />
                    <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "6px" }} />
                    <Line type="monotone" dataKey="value" stroke="hsl(var(--chart-1))" dot={false} strokeWidth={2} name="Uptime %" />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="py-12 text-center text-muted-foreground text-sm">No metric data yet.</div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Alert Dialog */}
      <Dialog open={alertOpen} onOpenChange={setAlertOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Create Alert</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Application</Label>
              <Select value={alertForm.appId || "none"} onValueChange={(v) => setAlertForm({ ...alertForm, appId: v === "none" ? "" : v })}>
                <SelectTrigger><SelectValue placeholder="All apps" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No specific app</SelectItem>
                  {apps?.map((a) => <SelectItem key={a.id} value={String(a.id)}>{a.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div><Label>Title *</Label><Input value={alertForm.title} onChange={(e) => setAlertForm({ ...alertForm, title: e.target.value })} /></div>
            <div><Label>Description</Label><Input value={alertForm.description} onChange={(e) => setAlertForm({ ...alertForm, description: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Severity</Label>
                <Select value={alertForm.severity} onValueChange={(v) => setAlertForm({ ...alertForm, severity: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="info">Info</SelectItem>
                    <SelectItem value="warning">Warning</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Type</Label>
                <Select value={alertForm.type} onValueChange={(v) => setAlertForm({ ...alertForm, type: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="performance">Performance</SelectItem>
                    <SelectItem value="security">Security</SelectItem>
                    <SelectItem value="budget">Budget</SelectItem>
                    <SelectItem value="task">Task</SelectItem>
                    <SelectItem value="custom">Custom</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAlertOpen(false)}>Cancel</Button>
            <Button disabled={!alertForm.title || createAlert.isPending} onClick={() => {
              createAlert.mutate({ data: { appId: alertForm.appId ? Number(alertForm.appId) : null, title: alertForm.title, description: alertForm.description || null, severity: alertForm.severity, type: alertForm.type } }, {
                onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListAlertsQueryKey() }); setAlertOpen(false); }
              });
            }}>Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
