import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListResources, useCreateResource, useDeleteResource,
  useListAllocations, useCreateAllocation, useDeleteAllocation,
  useGetCapacityOverview, useListApps,
  getListResourcesQueryKey, getListAllocationsQueryKey, getGetCapacityOverviewQueryKey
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
import { Plus, Trash2, Users, BarChart2 } from "lucide-react";

export default function Resources() {
  const queryClient = useQueryClient();
  const [resourceOpen, setResourceOpen] = useState(false);
  const [allocOpen, setAllocOpen] = useState(false);
  const [resourceForm, setResourceForm] = useState({ name: "", role: "", email: "", department: "", skills: "", availabilityPercent: "100", hourlyRate: "" });
  const [allocForm, setAllocForm] = useState({ resourceId: "", appId: "", allocationPercent: "100", role: "" });

  const { data: resources, isLoading: loadingResources } = useListResources();
  const { data: allocations, isLoading: loadingAllocs } = useListAllocations();
  const { data: capacity, isLoading: loadingCapacity } = useGetCapacityOverview();
  const { data: apps } = useListApps();

  const createResource = useCreateResource();
  const deleteResource = useDeleteResource();
  const createAllocation = useCreateAllocation();
  const deleteAllocation = useDeleteAllocation();

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Resource Management</h1>
        <p className="text-muted-foreground text-sm mt-1">Team members, allocations, and capacity</p>
      </div>

      <Tabs defaultValue="team">
        <TabsList>
          <TabsTrigger value="team">Team Members</TabsTrigger>
          <TabsTrigger value="allocations">Allocations</TabsTrigger>
          <TabsTrigger value="capacity">Capacity Overview</TabsTrigger>
        </TabsList>

        {/* Team Members */}
        <TabsContent value="team" className="mt-4 space-y-4">
          <div className="flex justify-end">
            <Button onClick={() => setResourceOpen(true)} size="sm"><Plus className="h-4 w-4 mr-2" /> Add Member</Button>
          </div>
          {loadingResources ? <Skeleton className="h-64 w-full" /> : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {resources && resources.length > 0 ? resources.map((r) => (
                <Card key={r.id} className="border-card-border">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-sm">
                          {r.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-semibold text-sm">{r.name}</div>
                          <div className="text-xs text-muted-foreground">{r.role}</div>
                        </div>
                      </div>
                      <button onClick={() => deleteResource.mutate({ id: r.id }, { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListResourcesQueryKey() }) })}>
                        <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                      </button>
                    </div>
                    <div className="mt-3 space-y-1.5 text-xs text-muted-foreground">
                      {r.email && <div>{r.email}</div>}
                      {r.department && <div>{r.department}</div>}
                      {r.skills && <div className="text-foreground/70">{r.skills}</div>}
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">Availability</span>
                      <Badge variant="outline">{r.availabilityPercent}%</Badge>
                    </div>
                    {r.hourlyRate && (
                      <div className="mt-1 flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">Rate</span>
                        <span className="text-xs font-medium">${r.hourlyRate}/hr</span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )) : (
                <Card className="col-span-3 border-card-border">
                  <CardContent className="py-12 text-center text-muted-foreground text-sm">No team members yet.</CardContent>
                </Card>
              )}
            </div>
          )}
        </TabsContent>

        {/* Allocations */}
        <TabsContent value="allocations" className="mt-4 space-y-4">
          <div className="flex justify-end">
            <Button onClick={() => setAllocOpen(true)} size="sm"><Plus className="h-4 w-4 mr-2" /> Add Allocation</Button>
          </div>
          {loadingAllocs ? <Skeleton className="h-64 w-full" /> : (
            <Card className="border-card-border">
              <div className="divide-y divide-border">
                {allocations && allocations.length > 0 ? allocations.map((a) => (
                  <div key={a.id} className="flex items-center justify-between px-4 py-3">
                    <div>
                      <div className="text-sm font-medium">{a.resourceName}</div>
                      <div className="text-xs text-muted-foreground">{a.appName}{a.role && ` · ${a.role}`}</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant="outline">{a.allocationPercent}%</Badge>
                      {a.startDate && <span className="text-xs text-muted-foreground">{a.startDate} – {a.endDate || "ongoing"}</span>}
                      <button onClick={() => deleteAllocation.mutate({ id: a.id }, { onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListAllocationsQueryKey() }); queryClient.invalidateQueries({ queryKey: getGetCapacityOverviewQueryKey() }); } })}>
                        <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                      </button>
                    </div>
                  </div>
                )) : (
                  <div className="py-12 text-center text-muted-foreground text-sm">No allocations defined.</div>
                )}
              </div>
            </Card>
          )}
        </TabsContent>

        {/* Capacity */}
        <TabsContent value="capacity" className="mt-4">
          {loadingCapacity ? <Skeleton className="h-64 w-full" /> : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {capacity && capacity.length > 0 ? capacity.map((c) => (
                <Card key={c.resourceId} className="border-card-border">
                  <CardContent className="p-4">
                    <div className="flex justify-between items-center mb-2">
                      <div>
                        <div className="font-semibold text-sm">{c.resourceName}</div>
                        <div className="text-xs text-muted-foreground">{c.role}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-bold">{c.available}% free</div>
                        <div className="text-xs text-muted-foreground">{c.totalAllocated}% allocated</div>
                      </div>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${c.totalAllocated > 90 ? "bg-red-500" : c.totalAllocated > 70 ? "bg-amber-500" : "bg-emerald-500"}`}
                        style={{ width: `${Math.min(100, c.totalAllocated)}%` }}
                      />
                    </div>
                    {c.apps.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {c.apps.map((app) => <Badge key={app} variant="secondary" className="text-xs">{app}</Badge>)}
                      </div>
                    )}
                  </CardContent>
                </Card>
              )) : (
                <Card className="col-span-2 border-card-border">
                  <CardContent className="py-12 text-center text-muted-foreground text-sm">No capacity data. Add team members first.</CardContent>
                </Card>
              )}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Resource Dialog */}
      <Dialog open={resourceOpen} onOpenChange={setResourceOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Add Team Member</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Name *</Label><Input value={resourceForm.name} onChange={(e) => setResourceForm({ ...resourceForm, name: e.target.value })} /></div>
              <div><Label>Role *</Label><Input placeholder="Frontend Dev" value={resourceForm.role} onChange={(e) => setResourceForm({ ...resourceForm, role: e.target.value })} /></div>
            </div>
            <div><Label>Email</Label><Input type="email" value={resourceForm.email} onChange={(e) => setResourceForm({ ...resourceForm, email: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Department</Label><Input value={resourceForm.department} onChange={(e) => setResourceForm({ ...resourceForm, department: e.target.value })} /></div>
              <div><Label>Availability %</Label><Input type="number" min="0" max="100" value={resourceForm.availabilityPercent} onChange={(e) => setResourceForm({ ...resourceForm, availabilityPercent: e.target.value })} /></div>
            </div>
            <div><Label>Skills</Label><Input placeholder="React, TypeScript, PostgreSQL" value={resourceForm.skills} onChange={(e) => setResourceForm({ ...resourceForm, skills: e.target.value })} /></div>
            <div><Label>Hourly Rate ($)</Label><Input type="number" value={resourceForm.hourlyRate} onChange={(e) => setResourceForm({ ...resourceForm, hourlyRate: e.target.value })} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setResourceOpen(false)}>Cancel</Button>
            <Button disabled={!resourceForm.name || !resourceForm.role || createResource.isPending} onClick={() => {
              createResource.mutate({ data: { name: resourceForm.name, role: resourceForm.role, email: resourceForm.email || null, department: resourceForm.department || null, skills: resourceForm.skills || null, availabilityPercent: Number(resourceForm.availabilityPercent), hourlyRate: resourceForm.hourlyRate ? Number(resourceForm.hourlyRate) : null } }, {
                onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListResourcesQueryKey() }); setResourceOpen(false); }
              });
            }}>Add</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Allocation Dialog */}
      <Dialog open={allocOpen} onOpenChange={setAllocOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Add Allocation</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Team Member *</Label>
              <Select value={allocForm.resourceId || "none"} onValueChange={(v) => setAllocForm({ ...allocForm, resourceId: v === "none" ? "" : v })}>
                <SelectTrigger><SelectValue placeholder="Select member" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Select member</SelectItem>
                  {resources?.map((r) => <SelectItem key={r.id} value={String(r.id)}>{r.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div><Label>Application *</Label>
              <Select value={allocForm.appId || "none"} onValueChange={(v) => setAllocForm({ ...allocForm, appId: v === "none" ? "" : v })}>
                <SelectTrigger><SelectValue placeholder="Select app" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Select app</SelectItem>
                  {apps?.map((a) => <SelectItem key={a.id} value={String(a.id)}>{a.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Allocation %</Label><Input type="number" min="1" max="100" value={allocForm.allocationPercent} onChange={(e) => setAllocForm({ ...allocForm, allocationPercent: e.target.value })} /></div>
              <div><Label>Role</Label><Input placeholder="Lead Dev" value={allocForm.role} onChange={(e) => setAllocForm({ ...allocForm, role: e.target.value })} /></div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAllocOpen(false)}>Cancel</Button>
            <Button disabled={!allocForm.resourceId || !allocForm.appId || createAllocation.isPending} onClick={() => {
              createAllocation.mutate({ data: { resourceId: Number(allocForm.resourceId), appId: Number(allocForm.appId), allocationPercent: Number(allocForm.allocationPercent), role: allocForm.role || null } }, {
                onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListAllocationsQueryKey() }); queryClient.invalidateQueries({ queryKey: getGetCapacityOverviewQueryKey() }); setAllocOpen(false); }
              });
            }}>Add</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
