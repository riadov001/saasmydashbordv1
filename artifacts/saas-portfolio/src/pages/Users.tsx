import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useListUsers, useCreateUser, useUpdateUser, useDeleteUser, getListUsersQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Trash2, UserCircle } from "lucide-react";

const ROLE_COLORS: Record<string, string> = {
  admin: "bg-red-50 text-red-600 border-red-200",
  manager: "bg-purple-50 text-purple-600 border-purple-200",
  developer: "bg-blue-50 text-blue-600 border-blue-200",
  viewer: "bg-gray-50 text-gray-600 border-gray-200",
};

export default function Users() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", role: "developer", department: "" });

  const { data: users, isLoading } = useListUsers();
  const createUser = useCreateUser();
  const deleteUser = useDeleteUser();
  const updateUser = useUpdateUser();

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">User Management</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage users, roles, and access control</p>
        </div>
        <Button onClick={() => setOpen(true)} size="sm"><Plus className="h-4 w-4 mr-2" /> Add User</Button>
      </div>

      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <Card className="border-card-border">
          <div className="divide-y divide-border">
            {users && users.length > 0 ? users.map((u) => (
              <div key={u.id} className="flex items-center justify-between px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-sm">
                    {u.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="text-sm font-medium flex items-center gap-2">
                      {u.name}
                      {!u.active && <Badge variant="secondary" className="text-xs">Inactive</Badge>}
                    </div>
                    <div className="text-xs text-muted-foreground flex gap-2">
                      <span>{u.email}</span>
                      {u.department && <><span>·</span><span>{u.department}</span></>}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${ROLE_COLORS[u.role] ?? ""}`}>{u.role}</span>
                  <Select value={u.role} onValueChange={(v) => updateUser.mutate({ id: u.id, data: { role: v } }, { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() }) })}>
                    <SelectTrigger className="h-7 w-28 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">Admin</SelectItem>
                      <SelectItem value="manager">Manager</SelectItem>
                      <SelectItem value="developer">Developer</SelectItem>
                      <SelectItem value="viewer">Viewer</SelectItem>
                    </SelectContent>
                  </Select>
                  <button onClick={() => {
                    updateUser.mutate({ id: u.id, data: { active: !u.active } }, { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() }) });
                  }} className="text-xs text-muted-foreground hover:text-foreground">
                    {u.active ? "Deactivate" : "Activate"}
                  </button>
                  <button onClick={() => deleteUser.mutate({ id: u.id }, { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() }) })}>
                    <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                  </button>
                </div>
              </div>
            )) : (
              <div className="py-12 text-center">
                <UserCircle className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
                <div className="text-muted-foreground text-sm">No users yet.</div>
              </div>
            )}
          </div>
        </Card>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Add User</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Name *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div><Label>Email *</Label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Role</Label>
                <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="manager">Manager</SelectItem>
                    <SelectItem value="developer">Developer</SelectItem>
                    <SelectItem value="viewer">Viewer</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Department</Label><Input placeholder="Engineering" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} /></div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button disabled={!form.name || !form.email || createUser.isPending} onClick={() => {
              createUser.mutate({ data: { name: form.name, email: form.email, role: form.role, department: form.department || null } }, {
                onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() }); setOpen(false); setForm({ name: "", email: "", role: "developer", department: "" }); }
              });
            }}>Add User</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
