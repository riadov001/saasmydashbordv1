import { useState, useCallback } from "react";
import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, User, Calendar, Tag, Plus, AlertCircle, Clock, CheckCircle2, CircleDot, XCircle } from "lucide-react";

export type TaskStatus = "todo" | "in_progress" | "review" | "done" | "blocked";
export type TaskPriority = "low" | "medium" | "high" | "critical";

export interface KanbanTask {
  id: number;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignee?: string;
  dueDate?: string;
  appName?: string;
  appId?: number;
}

interface Column {
  id: TaskStatus;
  label: string;
  color: string;
  bg: string;
  icon: React.ElementType;
}

const COLUMNS: Column[] = [
  { id: "todo", label: "À faire", color: "text-slate-600", bg: "bg-slate-100", icon: CircleDot },
  { id: "in_progress", label: "En cours", color: "text-blue-600", bg: "bg-blue-50", icon: Clock },
  { id: "review", label: "En révision", color: "text-amber-600", bg: "bg-amber-50", icon: AlertCircle },
  { id: "done", label: "Terminé", color: "text-green-600", bg: "bg-green-50", icon: CheckCircle2 },
  { id: "blocked", label: "Bloqué", color: "text-red-600", bg: "bg-red-50", icon: XCircle },
];

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  critical: "bg-red-100 text-red-700 border-red-200",
  high: "bg-orange-100 text-orange-700 border-orange-200",
  medium: "bg-amber-100 text-amber-700 border-amber-200",
  low: "bg-green-100 text-green-700 border-green-200",
};

const PRIORITY_LABELS: Record<TaskPriority, string> = {
  critical: "Critique",
  high: "Haute",
  medium: "Moyenne",
  low: "Basse",
};

function TaskCard({ task, isDragging }: { task: KanbanTask; isDragging?: boolean }) {
  const formattedDate = task.dueDate
    ? new Date(task.dueDate).toLocaleDateString("fr-FR", { day: "2-digit", month: "short" })
    : null;

  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== "done";

  return (
    <div className={`bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm hover:shadow-md transition-all ${isDragging ? "rotate-2 shadow-xl opacity-90" : ""}`}>
      {/* Priority + App */}
      <div className="flex items-center gap-2 mb-2.5">
        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${PRIORITY_STYLES[task.priority]}`}>
          {PRIORITY_LABELS[task.priority]}
        </span>
        {task.appName && (
          <span className="text-[10px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full flex items-center gap-1">
            <Tag className="w-2.5 h-2.5" />
            {task.appName}
          </span>
        )}
      </div>

      {/* Title */}
      <p className="text-sm font-semibold text-slate-800 leading-snug mb-2">{task.title}</p>

      {/* Description */}
      {task.description && (
        <p className="text-xs text-slate-500 leading-relaxed mb-2.5 line-clamp-2">{task.description}</p>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between pt-2 border-t border-slate-100">
        {task.assignee ? (
          <div className="flex items-center gap-1.5">
            <div className="w-5 h-5 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center">
              <span className="text-[8px] font-bold text-white">{task.assignee.charAt(0).toUpperCase()}</span>
            </div>
            <span className="text-xs text-slate-500 truncate max-w-[80px]">{task.assignee}</span>
          </div>
        ) : (
          <div className="flex items-center gap-1">
            <User className="w-3.5 h-3.5 text-slate-300" />
            <span className="text-xs text-slate-300">Non assigné</span>
          </div>
        )}
        {formattedDate && (
          <div className={`flex items-center gap-1 text-xs font-medium ${isOverdue ? "text-red-500" : "text-slate-400"}`}>
            <Calendar className="w-3 h-3" />
            {formattedDate}
          </div>
        )}
      </div>
    </div>
  );
}

function SortableTaskCard({ task }: { task: KanbanTask }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.3 : 1,
  };

  return (
    <div ref={setNodeRef} style={style}>
      <div className="relative group">
        <div
          {...attributes}
          {...listeners}
          className="absolute left-0 top-0 bottom-0 w-6 flex items-center justify-center opacity-0 group-hover:opacity-100 cursor-grab active:cursor-grabbing z-10"
        >
          <GripVertical className="w-3.5 h-3.5 text-slate-400" />
        </div>
        <div className="pl-1">
          <TaskCard task={task} isDragging={isDragging} />
        </div>
      </div>
    </div>
  );
}

function KanbanColumn({
  column,
  tasks,
  onAddTask,
}: {
  column: Column;
  tasks: KanbanTask[];
  onAddTask?: (status: TaskStatus) => void;
}) {
  const Icon = column.icon;

  return (
    <div className="flex flex-col min-w-[280px] w-[280px] bg-slate-50 rounded-2xl border border-slate-200">
      {/* Column header */}
      <div className="px-4 py-3 flex items-center justify-between border-b border-slate-200">
        <div className="flex items-center gap-2">
          <Icon className={`w-4 h-4 ${column.color}`} />
          <span className={`text-sm font-semibold ${column.color}`}>{column.label}</span>
          <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${column.bg} ${column.color}`}>
            {tasks.length}
          </span>
        </div>
        {onAddTask && (
          <button
            onClick={() => onAddTask(column.id)}
            className="w-6 h-6 rounded-lg bg-white border border-slate-200 hover:border-blue-400 hover:text-blue-600 flex items-center justify-center text-slate-400 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Tasks */}
      <div className="flex-1 p-3 space-y-2.5 min-h-[200px] overflow-y-auto max-h-[calc(100vh-260px)]">
        <SortableContext items={tasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
          {tasks.map(task => (
            <SortableTaskCard key={task.id} task={task} />
          ))}
        </SortableContext>
        {tasks.length === 0 && (
          <div className="flex flex-col items-center justify-center py-8 text-slate-400">
            <div className="w-10 h-10 rounded-xl bg-white border border-dashed border-slate-300 flex items-center justify-center mb-2">
              <Plus className="w-4 h-4" />
            </div>
            <p className="text-xs">Glisser une tâche ici</p>
          </div>
        )}
      </div>
    </div>
  );
}

interface KanbanBoardProps {
  tasks: KanbanTask[];
  onStatusChange?: (taskId: number, newStatus: TaskStatus) => void;
  onAddTask?: (status: TaskStatus) => void;
}

export default function KanbanBoard({ tasks, onStatusChange, onAddTask }: KanbanBoardProps) {
  const [activeTask, setActiveTask] = useState<KanbanTask | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const getTasksByStatus = useCallback(
    (status: TaskStatus) => tasks.filter(t => t.status === status),
    [tasks]
  );

  function handleDragStart(event: DragStartEvent) {
    const task = tasks.find(t => t.id === event.active.id);
    if (task) setActiveTask(task);
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveTask(null);

    if (!over) return;

    const overId = over.id;
    const activeTask = tasks.find(t => t.id === active.id);
    if (!activeTask) return;

    // Dropped onto a column id
    if (COLUMNS.some(c => c.id === overId)) {
      if (activeTask.status !== overId) {
        onStatusChange?.(activeTask.id, overId as TaskStatus);
      }
      return;
    }

    // Dropped onto another task — move to its column
    const targetTask = tasks.find(t => t.id === overId);
    if (targetTask && targetTask.status !== activeTask.status) {
      onStatusChange?.(activeTask.id, targetTask.status);
    }
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex gap-4 overflow-x-auto pb-4 min-h-[500px]">
        {COLUMNS.map(col => (
          <KanbanColumn
            key={col.id}
            column={col}
            tasks={getTasksByStatus(col.id)}
            onAddTask={onAddTask}
          />
        ))}
      </div>

      <DragOverlay>
        {activeTask && <TaskCard task={activeTask} isDragging />}
      </DragOverlay>
    </DndContext>
  );
}
