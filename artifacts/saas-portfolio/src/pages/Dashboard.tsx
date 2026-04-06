import { useGetDashboardSummary, useGetDashboardActivity, useGetDashboardFinancials } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { Server, ListTodo, DollarSign, AlertTriangle, TrendingUp, Users } from "lucide-react";

function formatCurrency(n: number) {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  return `$${n.toFixed(0)}`;
}

export default function Dashboard() {
  const { data: summary, isLoading: loadingSummary } = useGetDashboardSummary();
  const { data: activity, isLoading: loadingActivity } = useGetDashboardActivity();
  const { data: financials, isLoading: loadingFinancials } = useGetDashboardFinancials();

  const kpis = [
    { label: "Total Apps", value: summary?.totalApps ?? 0, sub: `${summary?.activeApps ?? 0} active`, icon: Server, color: "text-blue-500" },
    { label: "Open Tasks", value: summary?.openTasks ?? 0, sub: "in progress", icon: ListTodo, color: "text-amber-500" },
    { label: "Total Budget", value: formatCurrency(summary?.totalBudget ?? 0), sub: `${formatCurrency(summary?.totalSpent ?? 0)} spent`, icon: DollarSign, color: "text-emerald-500" },
    { label: "Critical Alerts", value: summary?.criticalAlerts ?? 0, sub: "unresolved", icon: AlertTriangle, color: "text-red-500" },
    { label: "Avg ROI", value: `${(summary?.averageRoi ?? 0).toFixed(1)}%`, sub: "portfolio avg", icon: TrendingUp, color: "text-purple-500" },
    { label: "Resource Util.", value: `${(summary?.resourceUtilization ?? 0).toFixed(0)}%`, sub: "utilization rate", icon: Users, color: "text-teal-500" },
  ];

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Portfolio Overview</h1>
        <p className="text-muted-foreground text-sm mt-1">SaaS & Mobile Application Dashboard</p>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {kpis.map((kpi) => (
          <Card key={kpi.label} className="border-card-border">
            <CardContent className="p-4">
              {loadingSummary ? (
                <Skeleton className="h-12 w-full" />
              ) : (
                <div className="flex flex-col gap-1">
                  <kpi.icon className={`h-5 w-5 ${kpi.color}`} />
                  <div className="text-2xl font-bold mt-1">{kpi.value}</div>
                  <div className="text-xs text-muted-foreground leading-tight">
                    <span className="font-medium text-foreground/80">{kpi.label}</span>
                    <br />{kpi.sub}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Financial Chart */}
        <Card className="lg:col-span-2 border-card-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Financial Overview</CardTitle>
          </CardHeader>
          <CardContent>
            {loadingFinancials ? (
              <Skeleton className="h-48 w-full" />
            ) : financials?.months && financials.months.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={financials.months} barGap={4}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                  <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`} />
                  <Tooltip formatter={(v: number) => formatCurrency(v)} contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "6px" }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="budget" name="Budget" fill="hsl(var(--chart-1))" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="spent" name="Spent" fill="hsl(var(--chart-3))" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">
                No financial data yet. Add budgets to see overview.
              </div>
            )}
          </CardContent>
        </Card>

        {/* Activity Feed */}
        <Card className="border-card-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {loadingActivity ? (
              <div className="p-4 space-y-3">
                {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
              </div>
            ) : activity && activity.length > 0 ? (
              <div className="divide-y divide-border max-h-72 overflow-y-auto">
                {activity.map((item) => (
                  <div key={item.id} className="px-4 py-3 hover:bg-muted/30 transition-colors">
                    <div className="text-sm font-medium text-foreground/90 leading-tight">{item.description}</div>
                    <div className="text-xs text-muted-foreground mt-0.5 flex gap-2">
                      <span>{item.userName}</span>
                      <span>·</span>
                      <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 text-center text-muted-foreground text-sm">No recent activity</div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
