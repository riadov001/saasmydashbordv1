import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useListTasks, useCreateTask, useUpdateTask, useDeleteTask, useGetGanttData, useListApps, useListUsers, getListTasksQueryKey, getGetGanttDataQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Trash2, ListTodo, Columns } from "lucide-react";
import KanbanBoard, { type TaskStatus, type KanbanTask } from "../components/kanban/KanbanBoard";

const STATUS_COLORS: Record<string, string> = {
  todo: "bg-gray-100 text-gray-600",
  in_progress: "bg-blue-100 text-blue-700",
  review: "bg-purple-100 text-purple-700",
  done: "bg-emerald-100 text-emerald-700",
  blocked: "bg-red-100 text-red-700",
};

const PRIORITY_COLORS: Record<string, string> = {
  low: "bg-gray-100 text-gray-500",
  medium: "bg-yellow-100 text-yellow-700",
  high: "bg-orange-100 text-orange-700",
  critical: "bg-red-100 text-red-700",
};

function GanttChart({ tasks }: { tasks: { id: number; title: string; startDate?: string | null; dueDate?: string | null; status: string; priority: string; progress: number }[] }) {
  const withDates = tasks.filter((t) => t.startDate && t.dueDate);
  if (withDates.length === 0) {
    return <div className="py-12 text-center text-muted-foreground text-sm">No tasks with date ranges to display in Gantt view.</div>;
  }

  const dates = withDates.flatMap((t) => [new Date(t.startDate!), new Date(t.dueDate!)]);
  const minDate = new Date(Math.min(...dates.map((d) => d.getTime())));
  const maxDate = new Date(Math.max(...dates.map((d) => d.getTime())));
  const totalDays = Math.max(1, Math.ceil((maxDate.getTime() - minDate.getTime()) / 86400000)) + 1;

  const statusColor: Record<string, string> = {
    todo: "#6b7280",
    in_progress: "#3b82f6",
    review: "#8b5cf6",
    done: "#10b981",
    blocked: "#ef4444",
  };

  return (
    <div className="overflow-x-auto">
      <div className="min-w-[700px]">
        <div className="space-y-1.5 py-2">
          {withDates.map((task) => {
            const start = new Date(task.startDate!);
            const end = new Date(task.dueDate!);
            const startOffset = Math.ceil((start.getTime() - minDate.getTime()) / 86400000);
            const duration = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / 86400000));
            const leftPercent = (startOffset / totalDays) * 100;
            const widthPercent = (duration / totalDays) * 100;

            return (
              <div key={task.id} className="flex items-center gap-3 h-8">
                <div className="w-40 shrink-0 text-sm truncate text-foreground/80 text-right pr-2">{task.title}</div>
                <div className="flex-1 relative h-6 bg-muted rounded">
                  <div
                    className="absolute top-0 h-full rounded flex items-center px-2 text-white text-xs font-medium overflow-hidden"
                    style={{
                      left: `${leftPercent}%`,
                      width: `${widthPercent}%`,
                      background: statusColor[task.status] ?? "#6b7280",
                      minWidth: "30px",
                    }}
                  >
                    {task.title}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <div className="flex ml-44 gap-0 border-t border-border pt-1">
          <div className="text-xs text-muted-foreground">{minDate.toLocaleDateString()}</div>
          <div className="flex-1" />
          <div className="text-xs text-muted-foreground">{maxDate.toLocaleDateString()}</div>
        </div>
      </div>
    </div>
  );
}

export default function Tasks() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [filterStatus, setFilterStatus] = useState("");
  const [form, setForm] = useState({
    title: "", description: "", appId: "", assigneeId: "", status: "todo", priority: "medium",
    startDate: "", dueDate: "", estimatedHours: "",
  });

  const { data: tasks, isLoading } = useListTasks({ status: filterStatus || undefined });
  const { data: ganttData } = useGetGanttData();
  const { data: apps } = useListApps();
  const { data: users } = useListUsers();
  const createTask = useCreateTask();
  const deleteTask = useDeleteTask();
  const updateTask = useUpdateTask();

  function handleCreate() {
    if (!form.title) return;
    createTask.mutate(
      {
        data: {
          title: form.title,
          description: form.description || null,
          appId: form.appId ? Number(form.appId) : null,
          assigneeId: form.assigneeId ? Number(form.assigneeId) : null,
          status: form.status,
          priority: form.priority,
          startDate: form.startDate || null,
          dueDate: form.dueDate || null,
          estimatedHours: form.estimatedHours ? Number(form.estimatedHours) : null,
          dependsOn: [],
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetGanttDataQueryKey() });
          setOpen(false);
          setForm({ title: "", description: "", appId: "", assigneeId: "", status: "todo", priority: "medium", startDate: "", dueDate: "", estimatedHours: "" });
        },
      }
    );
  }

  function handleStatusChange(taskId: number, status: string) {
    updateTask.mutate(
      { id: taskId, data: { status } },
      { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() }) }
    );
  }

  const kanbanTasks: KanbanTask[] = (tasks ?? []).map(t => ({
    id: t.id,
    title: t.title,
    description: t.description ?? undefined,
    status: (t.status as TaskStatus) ?? "todo",
    priority: (t.priority as KanbanTask["priority"]) ?? "medium",
    assignee: t.assigneeName ?? undefined,
    dueDate: t.dueDate ?? undefined,
    appName: t.appName ?? undefined,
    appId: t.appId ?? undefined,
  }));

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Tâches & Planification</h1>
          <p className="text-muted-foreground text-sm mt-1">Gérez les tâches de toutes vos applications</p>
        </div>
        <Button onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4 mr-2" /> Nouvelle tâche
        </Button>
      </div>

      <Tabs defaultValue="kanban">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <TabsList>
            <TabsTrigger value="kanban" className="flex items-center gap-1.5">
              <Columns className="w-3.5 h-3.5" /> Kanban
            </TabsTrigger>
            <TabsTrigger value="list" className="flex items-center gap-1.5">
              <ListTodo className="w-3.5 h-3.5" /> Liste
            </TabsTrigger>
            <TabsTrigger value="gantt">Gantt</TabsTrigger>
          </TabsList>
          <Select value={filterStatus || "all"} onValueChange={(v) => setFilterStatus(v === "all" ? "" : v)}>
            <SelectTrigger className="w-40 h-8 text-sm">
              <SelectValue placeholder="Tous statuts" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous statuts</SelectItem>
              <SelectItem value="todo">À faire</SelectItem>
              <SelectItem value="in_progress">En cours</SelectItem>
              <SelectItem value="review">En révision</SelectItem>
              <SelectItem value="done">Terminé</SelectItem>
              <SelectItem value="blocked">Bloqué</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <TabsContent value="kanban" className="mt-4">
          {isLoading ? (
            <div className="flex gap-4">
              {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-64 w-72 rounded-2xl" />)}
            </div>
          ) : (
            <KanbanBoard
              tasks={kanbanTasks}
              onStatusChange={handleStatusChange}
              onAddTask={(status) => {
                setForm(f => ({ ...f, status }));
                setOpen(true);
              }}
            />
          )}
        </TabsContent>

        <TabsContent value="list" className="mt-4">
          {isLoading ? (
            <div className="space-y-2">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          ) : tasks && tasks.length > 0 ? (
            <Card className="border-card-border">
              <div className="divide-y divide-border">
                {tasks.map((task) => (
                  <div key={task.id} className="flex items-center justify-between px-4 py-3 hover:bg-muted/20 transition-colors">
                    <div className="flex items-center gap-3 min-w-0">
                      <ListTodo className="h-4 w-4 text-muted-foreground shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-medium truncate">{task.title}</div>
                        <div className="text-xs text-muted-foreground flex gap-2 mt-0.5">
                          {task.appName && <span>{task.appName}</span>}
                          {task.assigneeName && <span>· {task.assigneeName}</span>}
                          {task.dueDate && <span>· Due {task.dueDate}</span>}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${PRIORITY_COLORS[task.priority] ?? ""}`}>{task.priority}</span>
                      <Select value={task.status} onValueChange={(v) => handleStatusChange(task.id, v)}>
                        <SelectTrigger className="h-7 w-32 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="todo">To Do</SelectItem>
                          <SelectItem value="in_progress">In Progress</SelectItem>
                          <SelectItem value="review">Review</SelectItem>
                          <SelectItem value="done">Done</SelectItem>
                          <SelectItem value="blocked">Blocked</SelectItem>
                        </SelectContent>
                      </Select>
                      <button
                        className="p-1 rounded hover:bg-destructive/10"
                        onClick={() => {
                          deleteTask.mutate({ id: task.id }, { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() }) });
                        }}
                      >
                        <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          ) : (
            <Card className="border-card-border">
              <CardContent className="py-14 text-center text-muted-foreground text-sm">
                No tasks found. Create your first task.
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="gantt" className="mt-4">
          <Card className="border-card-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold">Gantt Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              {ganttData ? <GanttChart tasks={ganttData.tasks} /> : <Skeleton className="h-40 w-full" />}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>New Task</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Title *</Label>
              <Input placeholder="Task title..." value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Application</Label>
                <Select value={form.appId || "none"} onValueChange={(v) => setForm({ ...form, appId: v === "none" ? "" : v })}>
                  <SelectTrigger><SelectValue placeholder="Select app" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No app</SelectItem>
                    {apps?.map((a) => <SelectItem key={a.id} value={String(a.id)}>{a.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Assignee</Label>
                <Select value={form.assigneeId || "none"} onValueChange={(v) => setForm({ ...form, assigneeId: v === "none" ? "" : v })}>
                  <SelectTrigger><SelectValue placeholder="Select user" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Unassigned</SelectItem>
                    {users?.map((u) => <SelectItem key={u.id} value={String(u.id)}>{u.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Status</Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todo">To Do</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="review">Review</SelectItem>
                    <SelectItem value="done">Done</SelectItem>
                    <SelectItem value="blocked">Blocked</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Priority</Label>
                <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Start Date</Label>
                <Input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
              </div>
              <div>
                <Label>Due Date</Label>
                <Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
              </div>
            </div>
            <div>
              <Label>Estimated Hours</Label>
              <Input type="number" placeholder="0" value={form.estimatedHours} onChange={(e) => setForm({ ...form, estimatedHours: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={!form.title || createTask.isPending}>
              {createTask.isPending ? "Creating..." : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
