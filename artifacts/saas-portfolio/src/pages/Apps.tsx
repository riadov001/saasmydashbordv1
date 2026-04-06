import { useState } from "react";
import { Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { useListApps, useCreateApp, useDeleteApp, getListAppsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Trash2, ExternalLink, Server } from "lucide-react";

const STATUS_COLORS: Record<string, string> = {
  planning: "bg-blue-100 text-blue-700 border-blue-200",
  active: "bg-emerald-100 text-emerald-700 border-emerald-200",
  maintenance: "bg-amber-100 text-amber-700 border-amber-200",
  deprecated: "bg-orange-100 text-orange-700 border-orange-200",
  archived: "bg-gray-100 text-gray-600 border-gray-200",
};

const TYPE_COLORS: Record<string, string> = {
  saas: "bg-violet-100 text-violet-700",
  mobile: "bg-pink-100 text-pink-700",
  internal: "bg-teal-100 text-teal-700",
  api: "bg-sky-100 text-sky-700",
};

export default function Apps() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string>("");
  const [filterType, setFilterType] = useState<string>("");
  const [form, setForm] = useState({ name: "", description: "", type: "saas", status: "planning", platform: "", techStack: "" });

  const { data: apps, isLoading } = useListApps({ status: filterStatus || undefined, type: filterType || undefined });
  const createApp = useCreateApp();
  const deleteApp = useDeleteApp();

  function handleCreate() {
    if (!form.name) return;
    createApp.mutate(
      { data: { name: form.name, description: form.description || null, type: form.type, status: form.status, platform: form.platform || null, techStack: form.techStack || null } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListAppsQueryKey() });
          setOpen(false);
          setForm({ name: "", description: "", type: "saas", status: "planning", platform: "", techStack: "" });
        },
      }
    );
  }

  function handleDelete(id: number, e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    deleteApp.mutate({ id }, { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListAppsQueryKey() }) });
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Applications</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage your SaaS & mobile app portfolio</p>
        </div>
        <Button onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4 mr-2" /> New Application
        </Button>
      </div>

      <div className="flex gap-3">
        <Select value={filterStatus || "all"} onValueChange={(v) => setFilterStatus(v === "all" ? "" : v)}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="planning">Planning</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="maintenance">Maintenance</SelectItem>
            <SelectItem value="deprecated">Deprecated</SelectItem>
            <SelectItem value="archived">Archived</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterType || "all"} onValueChange={(v) => setFilterType(v === "all" ? "" : v)}>
          <SelectTrigger className="w-36">
            <SelectValue placeholder="All types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            <SelectItem value="saas">SaaS</SelectItem>
            <SelectItem value="mobile">Mobile</SelectItem>
            <SelectItem value="internal">Internal</SelectItem>
            <SelectItem value="api">API</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-44 w-full rounded-lg" />)}
        </div>
      ) : apps && apps.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {apps.map((app) => (
            <Link key={app.id} href={`/apps/${app.id}`}>
              <Card className="border-card-border hover:shadow-md transition-all cursor-pointer group hover:border-primary/40">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Server className="h-5 w-5 text-primary shrink-0" />
                      <span className="font-semibold text-base truncate">{app.name}</span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <ExternalLink className="h-4 w-4 opacity-0 group-hover:opacity-60 transition-opacity" />
                      <button
                        className="p-1 rounded hover:bg-destructive/10 transition-colors"
                        onClick={(e) => handleDelete(app.id, e)}
                      >
                        <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive transition-colors" />
                      </button>
                    </div>
                  </div>

                  {app.description && (
                    <p className="text-sm text-muted-foreground mt-2 line-clamp-2">{app.description}</p>
                  )}

                  <div className="flex flex-wrap gap-2 mt-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${STATUS_COLORS[app.status] ?? "bg-gray-100 text-gray-600"}`}>
                      {app.status}
                    </span>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${TYPE_COLORS[app.type] ?? "bg-gray-100 text-gray-600"}`}>
                      {app.type}
                    </span>
                    {app.platform && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                        {app.platform}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-border">
                    <div>
                      <div className="text-xs text-muted-foreground">MRR</div>
                      <div className="text-sm font-medium">{app.mrr ? `$${Number(app.mrr).toLocaleString()}` : "—"}</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground">Users</div>
                      <div className="text-sm font-medium">{app.users?.toLocaleString() ?? "—"}</div>
                    </div>
                  </div>

                  {app.techStack && (
                    <div className="mt-2 text-xs text-muted-foreground truncate">{app.techStack}</div>
                  )}
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <Card className="border-card-border">
          <CardContent className="py-16 text-center">
            <Server className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
            <div className="text-muted-foreground">No applications found. Create your first one.</div>
          </CardContent>
        </Card>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>New Application</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="app-name">Name *</Label>
              <Input id="app-name" placeholder="My SaaS App" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <Label htmlFor="app-desc">Description</Label>
              <Textarea id="app-desc" placeholder="Brief description..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Type</Label>
                <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="saas">SaaS</SelectItem>
                    <SelectItem value="mobile">Mobile</SelectItem>
                    <SelectItem value="internal">Internal</SelectItem>
                    <SelectItem value="api">API</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Status</Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="planning">Planning</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="maintenance">Maintenance</SelectItem>
                    <SelectItem value="deprecated">Deprecated</SelectItem>
                    <SelectItem value="archived">Archived</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label htmlFor="platform">Platform</Label>
              <Input id="platform" placeholder="web / ios / android" value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value })} />
            </div>
            <div>
              <Label htmlFor="techStack">Tech Stack</Label>
              <Input id="techStack" placeholder="React, Node.js, PostgreSQL..." value={form.techStack} onChange={(e) => setForm({ ...form, techStack: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={!form.name || createApp.isPending}>
              {createApp.isPending ? "Creating..." : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
