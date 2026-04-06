import { useParams, useLocation } from "wouter";
import { useGetApp, useGetAppStats, useListTasks, useListAllocations, useListBudgets } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Server, CheckCircle, DollarSign, Users, AlertTriangle, ShieldAlert } from "lucide-react";

export default function AppDetail() {
  const { id } = useParams<{ id: string }>();
  const appId = Number(id);
  const [, navigate] = useLocation();

  const { data: app, isLoading } = useGetApp(appId, { query: { enabled: !!appId } });
  const { data: stats } = useGetAppStats(appId, { query: { enabled: !!appId } });
  const { data: tasks } = useListTasks({ appId });
  const { data: allocations } = useListAllocations({ appId });
  const { data: budgets } = useListBudgets();
  const appBudgets = budgets?.filter((b) => b.appId === appId) ?? [];

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full" />
        <div className="grid grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20" />)}
        </div>
      </div>
    );
  }

  if (!app) {
    return (
      <div className="p-6">
        <div className="text-center py-16 text-muted-foreground">Application not found.</div>
      </div>
    );
  }

  const taskProgress = stats ? (stats.tasksTotal > 0 ? Math.round((stats.tasksDone / stats.tasksTotal) * 100) : 0) : 0;
  const budgetUtilization = stats ? (stats.budgetAllocated > 0 ? Math.round((stats.budgetSpent / stats.budgetAllocated) * 100) : 0) : 0;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => navigate("/apps")}>
          <ArrowLeft className="h-4 w-4 mr-1" /> Back
        </Button>
      </div>

      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <Server className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-2xl font-bold">{app.name}</h1>
            <div className="flex gap-2 mt-1">
              <Badge variant="outline">{app.type}</Badge>
              <Badge variant="outline">{app.status}</Badge>
              {app.platform && <Badge variant="outline">{app.platform}</Badge>}
            </div>
          </div>
        </div>
      </div>

      {app.description && <p className="text-muted-foreground">{app.description}</p>}

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border-card-border">
          <CardContent className="p-4">
            <CheckCircle className="h-5 w-5 text-emerald-500 mb-1" />
            <div className="text-2xl font-bold">{taskProgress}%</div>
            <div className="text-xs text-muted-foreground">Tasks Done ({stats?.tasksDone}/{stats?.tasksTotal})</div>
          </CardContent>
        </Card>
        <Card className="border-card-border">
          <CardContent className="p-4">
            <DollarSign className="h-5 w-5 text-blue-500 mb-1" />
            <div className="text-2xl font-bold">{budgetUtilization}%</div>
            <div className="text-xs text-muted-foreground">Budget Used (${(stats?.budgetSpent ?? 0).toLocaleString()})</div>
          </CardContent>
        </Card>
        <Card className="border-card-border">
          <CardContent className="p-4">
            <AlertTriangle className="h-5 w-5 text-red-500 mb-1" />
            <div className="text-2xl font-bold">{stats?.activeAlerts ?? 0}</div>
            <div className="text-xs text-muted-foreground">Active Alerts</div>
          </CardContent>
        </Card>
        <Card className="border-card-border">
          <CardContent className="p-4">
            <Users className="h-5 w-5 text-purple-500 mb-1" />
            <div className="text-2xl font-bold">{stats?.teamSize ?? 0}</div>
            <div className="text-xs text-muted-foreground">Team Members</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Tasks */}
        <Card className="border-card-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Tasks</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {tasks && tasks.length > 0 ? (
              <div className="divide-y divide-border max-h-64 overflow-y-auto">
                {tasks.slice(0, 10).map((task) => (
                  <div key={task.id} className="flex items-center justify-between px-4 py-2.5">
                    <span className="text-sm font-medium text-foreground/90 truncate">{task.title}</span>
                    <div className="flex gap-2 shrink-0">
                      <Badge variant="outline" className="text-xs">{task.status}</Badge>
                      <Badge variant="outline" className="text-xs">{task.priority}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="px-4 py-8 text-center text-muted-foreground text-sm">No tasks assigned</div>
            )}
          </CardContent>
        </Card>

        {/* Budgets */}
        <Card className="border-card-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Budgets</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {appBudgets.length > 0 ? (
              <div className="divide-y divide-border">
                {appBudgets.map((budget) => {
                  const utilization = budget.allocated > 0 ? (budget.spent / budget.allocated) * 100 : 0;
                  return (
                    <div key={budget.id} className="px-4 py-3">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-sm font-medium">{budget.name}</span>
                        <span className="text-xs text-muted-foreground">{budget.period}</span>
                      </div>
                      <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
                        <span>${budget.spent.toLocaleString()} spent</span>
                        <span>${budget.allocated.toLocaleString()} allocated</span>
                      </div>
                      <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${utilization > 90 ? "bg-red-500" : utilization > 70 ? "bg-amber-500" : "bg-emerald-500"}`}
                          style={{ width: `${Math.min(100, utilization)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="px-4 py-8 text-center text-muted-foreground text-sm">No budgets defined</div>
            )}
          </CardContent>
        </Card>

        {/* Team */}
        <Card className="border-card-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Team Allocation</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {allocations && allocations.length > 0 ? (
              <div className="divide-y divide-border">
                {allocations.map((a) => (
                  <div key={a.id} className="flex items-center justify-between px-4 py-2.5">
                    <div>
                      <div className="text-sm font-medium">{a.resourceName}</div>
                      <div className="text-xs text-muted-foreground">{a.role}</div>
                    </div>
                    <Badge variant="outline">{a.allocationPercent}%</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="px-4 py-8 text-center text-muted-foreground text-sm">No resources allocated</div>
            )}
          </CardContent>
        </Card>

        {/* Info */}
        <Card className="border-card-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Details</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 text-sm">
              {[
                { label: "Owner", value: app.ownerName },
                { label: "Tech Stack", value: app.techStack },
                { label: "Start Date", value: app.startDate },
                { label: "Launch Date", value: app.launchDate },
                { label: "MRR", value: app.mrr ? `$${Number(app.mrr).toLocaleString()}` : null },
                { label: "Users", value: app.users?.toLocaleString() },
                { label: "Complexity", value: app.complexityScore ? `${app.complexityScore}/10` : null },
              ].map(({ label, value }) => value ? (
                <div key={label} className="flex justify-between">
                  <span className="text-muted-foreground">{label}</span>
                  <span className="font-medium">{value}</span>
                </div>
              ) : null)}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
