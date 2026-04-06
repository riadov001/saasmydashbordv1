import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useListRisks, useCreateRisk, useUpdateRisk, useDeleteRisk, useGetRiskMatrix, useListApps, getListRisksQueryKey, getGetRiskMatrixQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Trash2, ShieldAlert } from "lucide-react";

const SEVERITY_COLORS: Record<string, string> = {
  low: "bg-gray-100 text-gray-600 border-gray-200",
  medium: "bg-yellow-50 text-yellow-700 border-yellow-200",
  high: "bg-orange-50 text-orange-700 border-orange-200",
  critical: "bg-red-50 text-red-700 border-red-200",
};

const RISK_DOT_COLORS: Record<string, string> = {
  low: "#10b981",
  medium: "#f59e0b",
  high: "#f97316",
  critical: "#ef4444",
};

function RiskMatrix({ items }: { items: { riskId: number; title: string; probability: number; impact: number; severity: string }[] }) {
  const levels = [1, 2, 3, 4, 5];
  const cellBg = (p: number, i: number) => {
    const score = p * i;
    if (score >= 20) return "bg-red-100";
    if (score >= 12) return "bg-orange-100";
    if (score >= 6) return "bg-yellow-100";
    return "bg-emerald-50";
  };

  return (
    <div className="overflow-x-auto">
      <div className="min-w-[500px]">
        <div className="text-xs text-center text-muted-foreground mb-2">Impact →</div>
        <div className="flex">
          <div className="flex flex-col justify-center w-8 mr-2">
            <div className="text-xs text-muted-foreground" style={{ writingMode: "vertical-rl", transform: "rotate(180deg)", whiteSpace: "nowrap" }}>← Probability</div>
          </div>
          <div className="flex-1">
            <div className="flex mb-1">
              <div className="w-8" />
              {levels.map((i) => (
                <div key={i} className="flex-1 text-xs text-center text-muted-foreground font-medium">{i}</div>
              ))}
            </div>
            {[...levels].reverse().map((p) => (
              <div key={p} className="flex mb-1">
                <div className="w-8 flex items-center justify-center text-xs text-muted-foreground font-medium">{p}</div>
                {levels.map((i) => {
                  const cellItems = items.filter((r) => r.probability === p && r.impact === i);
                  return (
                    <div key={i} className={`flex-1 h-14 mx-0.5 rounded ${cellBg(p, i)} relative flex flex-wrap items-center justify-center gap-0.5 p-1`}>
                      {cellItems.map((r) => (
                        <div
                          key={r.riskId}
                          className="w-3 h-3 rounded-full cursor-pointer"
                          style={{ background: RISK_DOT_COLORS[r.severity] ?? "#6b7280" }}
                          title={r.title}
                        />
                      ))}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-4 mt-3 justify-center">
          {Object.entries(RISK_DOT_COLORS).map(([sev, color]) => (
            <div key={sev} className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <div className="w-3 h-3 rounded-full" style={{ background: color }} />
              {sev}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Risks() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ appId: "", title: "", description: "", category: "technical", severity: "medium", probability: "3", impact: "3", status: "identified", mitigation: "", owner: "" });

  const { data: risks, isLoading } = useListRisks();
  const { data: matrix } = useGetRiskMatrix();
  const { data: apps } = useListApps();
  const createRisk = useCreateRisk();
  const deleteRisk = useDeleteRisk();
  const updateRisk = useUpdateRisk();

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Risk Management</h1>
          <p className="text-muted-foreground text-sm mt-1">Risk register and complexity tracking</p>
        </div>
        <Button onClick={() => setOpen(true)} size="sm"><Plus className="h-4 w-4 mr-2" /> Add Risk</Button>
      </div>

      <Tabs defaultValue="register">
        <TabsList>
          <TabsTrigger value="register">Risk Register</TabsTrigger>
          <TabsTrigger value="matrix">Risk Matrix</TabsTrigger>
        </TabsList>

        <TabsContent value="register" className="mt-4">
          {isLoading ? <Skeleton className="h-64 w-full" /> : (
            <Card className="border-card-border">
              <div className="divide-y divide-border">
                {risks && risks.length > 0 ? risks.map((r) => (
                  <div key={r.id} className="px-4 py-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <ShieldAlert className="h-4 w-4 text-muted-foreground shrink-0" />
                        <div className="min-w-0">
                          <div className="text-sm font-medium">{r.title}</div>
                          <div className="text-xs text-muted-foreground flex gap-2 mt-0.5">
                            {r.appName && <span>{r.appName}</span>}
                            <span>· {r.category}</span>
                            <span>· P{r.probability} × I{r.impact}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${SEVERITY_COLORS[r.severity] ?? ""}`}>{r.severity}</span>
                        <Select value={r.status} onValueChange={(v) => updateRisk.mutate({ id: r.id, data: { status: v } }, { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListRisksQueryKey() }) })}>
                          <SelectTrigger className="h-7 w-32 text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="identified">Identified</SelectItem>
                            <SelectItem value="mitigating">Mitigating</SelectItem>
                            <SelectItem value="mitigated">Mitigated</SelectItem>
                            <SelectItem value="accepted">Accepted</SelectItem>
                            <SelectItem value="closed">Closed</SelectItem>
                          </SelectContent>
                        </Select>
                        <button onClick={() => deleteRisk.mutate({ id: r.id }, { onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListRisksQueryKey() }); queryClient.invalidateQueries({ queryKey: getGetRiskMatrixQueryKey() }); } })}>
                          <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                        </button>
                      </div>
                    </div>
                    {r.mitigation && <div className="mt-1.5 ml-7 text-xs text-muted-foreground">Mitigation: {r.mitigation}</div>}
                  </div>
                )) : (
                  <div className="py-12 text-center text-muted-foreground text-sm">No risks registered.</div>
                )}
              </div>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="matrix" className="mt-4">
          <Card className="border-card-border">
            <CardHeader className="pb-2"><CardTitle className="text-base font-semibold">Probability vs Impact Matrix</CardTitle></CardHeader>
            <CardContent>
              {matrix ? <RiskMatrix items={matrix} /> : <Skeleton className="h-64 w-full" />}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>Add Risk</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Application</Label>
                <Select value={form.appId || "none"} onValueChange={(v) => setForm({ ...form, appId: v === "none" ? "" : v })}>
                  <SelectTrigger><SelectValue placeholder="Any" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No app</SelectItem>
                    {apps?.map((a) => <SelectItem key={a.id} value={String(a.id)}>{a.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Category</Label>
                <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="technical">Technical</SelectItem>
                    <SelectItem value="financial">Financial</SelectItem>
                    <SelectItem value="operational">Operational</SelectItem>
                    <SelectItem value="strategic">Strategic</SelectItem>
                    <SelectItem value="compliance">Compliance</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div><Label>Title *</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
            <div><Label>Description</Label><Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
            <div className="grid grid-cols-3 gap-3">
              <div><Label>Severity</Label>
                <Select value={form.severity} onValueChange={(v) => setForm({ ...form, severity: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Probability (1-5)</Label><Input type="number" min="1" max="5" value={form.probability} onChange={(e) => setForm({ ...form, probability: e.target.value })} /></div>
              <div><Label>Impact (1-5)</Label><Input type="number" min="1" max="5" value={form.impact} onChange={(e) => setForm({ ...form, impact: e.target.value })} /></div>
            </div>
            <div><Label>Mitigation Plan</Label><Textarea rows={2} value={form.mitigation} onChange={(e) => setForm({ ...form, mitigation: e.target.value })} /></div>
            <div><Label>Owner</Label><Input placeholder="Team member name" value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button disabled={!form.title || createRisk.isPending} onClick={() => {
              createRisk.mutate({ data: { appId: form.appId ? Number(form.appId) : null, title: form.title, description: form.description || null, category: form.category, severity: form.severity, probability: Number(form.probability), impact: Number(form.impact), status: form.status, mitigation: form.mitigation || null, owner: form.owner || null } }, {
                onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListRisksQueryKey() }); queryClient.invalidateQueries({ queryKey: getGetRiskMatrixQueryKey() }); setOpen(false); }
              });
            }}>Add Risk</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
