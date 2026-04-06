import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useListUsers, useUpdateUser, useDeleteUser, useListApps, getListUsersQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Trash2, UserCog, Crown, Shield, Edit2, Eye, EyeOff, Lock } from "lucide-react";
import { useAuth, type UserRole, getRoleLabel } from "../contexts/AuthContext";

type RoleId = "root_admin" | "super_admin" | "admin" | "developer" | "viewer";

const ROLE_CONFIG: Record<RoleId, { color: string; icon: React.ElementType | null; desc: string }> = {
  root_admin: { color: "bg-red-100 text-red-700 border-red-200", icon: Crown, desc: "Accès total CRUD + configuration système" },
  super_admin: { color: "bg-purple-100 text-purple-700 border-purple-200", icon: Shield, desc: "CRUD Finance/Billing + affichage complet" },
  admin: { color: "bg-blue-100 text-blue-700 border-blue-200", icon: null, desc: "Gère une équipe + apps prédéfinies" },
  developer: { color: "bg-green-100 text-green-700 border-green-200", icon: null, desc: "Créer des tâches sur les apps assignées" },
  viewer: { color: "bg-gray-100 text-gray-600 border-gray-200", icon: null, desc: "Lecture seule" },
};

const API_BASE = import.meta.env.BASE_URL.replace(/\/$/, "").replace("/saas-portfolio", "") || "";

interface UserForm {
  name: string; email: string; role: RoleId; department: string; password: string;
}

const EMPTY_FORM: UserForm = { name: "", email: "", role: "developer", department: "", password: "" };

function RoleBadge({ role }: { role: string }) {
  const cfg = ROLE_CONFIG[role as RoleId] ?? ROLE_CONFIG.viewer;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full border ${cfg.color}`}>
      {Icon && <Icon className="w-3 h-3" />}
      {getRoleLabel(role as UserRole)}
    </span>
  );
}

export default function Users() {
  const queryClient = useQueryClient();
  const { user: currentUser, hasRole } = useAuth();
  const [open, setOpen] = useState(false);
  const [editUser, setEditUser] = useState<{ id: number; name: string; role: string; appIds: string[] } | null>(null);
  const [form, setForm] = useState<UserForm>(EMPTY_FORM);
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const { data: users, isLoading } = useListUsers();
  const { data: apps } = useListApps();
  const deleteUser = useDeleteUser();
  const updateUser = useUpdateUser();

  const isRootAdmin = hasRole("root_admin");
  const isSuperAdmin = hasRole("super_admin");

  const allowedRoles: RoleId[] = isRootAdmin
    ? ["root_admin", "super_admin", "admin", "developer", "viewer"]
    : isSuperAdmin
    ? ["admin", "developer", "viewer"]
    : ["developer", "viewer"];

  function openCreate() {
    setForm(EMPTY_FORM);
    setEditUser(null);
    setError("");
    setOpen(true);
  }

  async function handleSave() {
    setError("");
    setSaving(true);
    try {
      const token = localStorage.getItem("saas_token");
      const body: Record<string, unknown> = {
        name: form.name,
        email: form.email,
        role: form.role,
        department: form.department || undefined,
        appIds: editUser?.appIds ? editUser.appIds.map(Number) : [],
      };
      if (form.password) body.password = form.password;

      const res = await fetch(`${API_BASE}/api/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: "include",
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Erreur de sauvegarde");
      }

      queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() });
      setOpen(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erreur");
    } finally {
      setSaving(false);
    }
  }

  const ROLE_HIERARCHY: Record<string, number> = {
    root_admin: 100, super_admin: 80, admin: 60, developer: 40, viewer: 20,
  };

  function canManageUser(userRole: string): boolean {
    if (!currentUser) return false;
    return ROLE_HIERARCHY[currentUser.role] > ROLE_HIERARCHY[userRole];
  }

  return (
    <div className="p-4 md:p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Gestion des utilisateurs</h1>
          <p className="text-muted-foreground text-sm mt-1">Contrôle d'accès basé sur les rôles (RBAC)</p>
        </div>
        {(isRootAdmin || isSuperAdmin) && (
          <Button onClick={openCreate} size="sm">
            <Plus className="h-4 w-4 mr-2" /> Nouvel utilisateur
          </Button>
        )}
      </div>

      {/* Role legend */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {(Object.entries(ROLE_CONFIG) as [RoleId, typeof ROLE_CONFIG[RoleId]][]).map(([role, cfg]) => {
          const Icon = cfg.icon;
          return (
            <div key={role} className="bg-white rounded-xl border border-slate-200 p-3">
              <div className="flex items-center gap-2 mb-1">
                {Icon && <Icon className={`w-3.5 h-3.5 ${cfg.color.split(" ")[1]}`} />}
                <span className={`text-xs font-bold ${cfg.color.split(" ")[1]}`}>{getRoleLabel(role as UserRole)}</span>
              </div>
              <p className="text-[10px] text-slate-500 leading-snug">{cfg.desc}</p>
            </div>
          );
        })}
      </div>

      {/* Users list */}
      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <Card className="border-card-border overflow-hidden">
          <div className="divide-y divide-border">
            {users && users.length > 0 ? users.map((u) => {
              const manageable = canManageUser(u.role);
              return (
                <div key={u.id} className={`flex items-center justify-between px-4 py-3 hover:bg-slate-50/50 transition-colors ${!u.active ? "opacity-60" : ""}`}>
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`h-9 w-9 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 ${
                      u.role === "root_admin" ? "bg-red-100 text-red-700" :
                      u.role === "super_admin" ? "bg-purple-100 text-purple-700" :
                      "bg-blue-100 text-blue-700"
                    }`}>
                      {u.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-slate-800">{u.name}</span>
                        {!u.active && <span className="text-[10px] font-medium bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">Inactif</span>}
                      </div>
                      <div className="text-xs text-slate-500 truncate">{u.email}{u.department ? ` · ${u.department}` : ""}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
                    <RoleBadge role={u.role} />
                    {manageable && (
                      <>
                        <button
                          onClick={() => {
                            setForm({ name: u.name, email: u.email, role: u.role as RoleId, department: u.department ?? "", password: "" });
                            setEditUser({ id: u.id, name: u.name, role: u.role, appIds: [] });
                            setError("");
                            setOpen(true);
                          }}
                          className="p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
                          title="Modifier"
                        >
                          <Edit2 className="w-3.5 h-3.5 text-slate-400 hover:text-slate-700" />
                        </button>
                        <button
                          onClick={() => updateUser.mutate(
                            { id: u.id, data: { active: !u.active } },
                            { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() }) }
                          )}
                          className={`text-xs font-medium px-2 py-1 rounded-lg transition-colors ${
                            u.active ? "text-amber-600 hover:bg-amber-50" : "text-green-600 hover:bg-green-50"
                          }`}
                        >
                          {u.active ? "Désactiver" : "Activer"}
                        </button>
                        {isRootAdmin && (
                          <button
                            onClick={() => deleteUser.mutate(
                              { id: u.id },
                              { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() }) }
                            )}
                            className="p-1.5 rounded-lg hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-slate-400 hover:text-red-500" />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            }) : (
              <div className="py-16 text-center">
                <UserCog className="h-12 w-12 mx-auto text-slate-200 mb-3" />
                <p className="text-slate-400 text-sm">Aucun utilisateur trouvé.</p>
              </div>
            )}
          </div>
        </Card>
      )}

      {/* Create / Edit Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editUser ? `Modifier ${editUser.name}` : "Nouvel utilisateur"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <Label>Nom complet *</Label>
                <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Jean Dupont" />
              </div>
              <div className="col-span-2">
                <Label>Email *</Label>
                <Input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="jean@example.com" />
              </div>
              <div>
                <Label>Rôle *</Label>
                <Select value={form.role} onValueChange={v => setForm(f => ({ ...f, role: v as RoleId }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {allowedRoles.map(r => (
                      <SelectItem key={r} value={r}>
                        <span className="flex items-center gap-2">
                          {getRoleLabel(r as UserRole)}
                          <span className="text-xs text-muted-foreground">— {ROLE_CONFIG[r].desc.slice(0, 30)}…</span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Département</Label>
                <Input value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} placeholder="Engineering" />
              </div>
              <div className="col-span-2">
                <Label className="flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-slate-500" />
                  {editUser ? "Nouveau mot de passe (laisser vide pour garder l'actuel)" : "Mot de passe *"}
                </Label>
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    value={form.password}
                    onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                    placeholder="••••••••"
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* App access for admin role */}
              {form.role === "admin" && apps && apps.length > 0 && (
                <div className="col-span-2">
                  <Label>Applications assignées (Admin)</Label>
                  <div className="mt-2 grid grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                    {apps.map(app => {
                      const selected = editUser?.appIds?.includes(String(app.id));
                      return (
                        <label key={app.id} className={`flex items-center gap-2 px-3 py-2 rounded-lg border cursor-pointer transition-colors ${selected ? "border-blue-400 bg-blue-50" : "border-slate-200 hover:bg-slate-50"}`}>
                          <input
                            type="checkbox"
                            checked={!!selected}
                            onChange={() => {
                              setEditUser(prev => {
                                if (!prev) return prev;
                                const ids = prev.appIds.includes(String(app.id))
                                  ? prev.appIds.filter(id => id !== String(app.id))
                                  : [...prev.appIds, String(app.id)];
                                return { ...prev, appIds: ids };
                              });
                            }}
                            className="rounded"
                          />
                          <span className="text-xs font-medium text-slate-700 truncate">{app.name}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-2.5 text-sm text-red-600">
                {error}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Annuler</Button>
            <Button
              disabled={!form.name || !form.email || (!editUser && !form.password) || saving}
              onClick={handleSave}
            >
              {saving ? "Enregistrement..." : editUser ? "Mettre à jour" : "Créer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
