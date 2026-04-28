import { format, isToday, isPast, isTomorrow, addHours, addDays } from "date-fns";
import { Task, TaskStatus, TaskPriority } from "@workspace/api-client-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MoreVertical, Clock, Edit2, Archive as ArchiveIcon, CheckCircle2, Trash2, CalendarClock } from "lucide-react";
import { cn } from "@/lib/utils";

interface TaskCardProps {
  task: Task;
  onEdit: (task: Task) => void;
  onAddtime: (task: Task) => void;
  onMarkDone: (id: number) => void;
  onArchive: (id: number) => void;
  onDelete: (id: number) => void;
}

const statusConfig = {
  [TaskStatus.PRIORITY]: { label: "Priority", color: "bg-red-100 text-red-700 border-red-200 dark:bg-red-500/20 dark:text-red-300 dark:border-red-500/30" },
  [TaskStatus.URGENT]: { label: "Urgent", color: "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/30" },
  [TaskStatus.READY]: { label: "Ready", color: "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/30" },
  [TaskStatus.OPEN]: { label: "Open", color: "bg-gray-100 text-gray-700 border-gray-200 dark:bg-zinc-800 dark:text-gray-300 dark:border-zinc-700" },
  [TaskStatus.COMPLETED]: { label: "Completed", color: "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-500/30" },
  [TaskStatus.ARCHIVED]: { label: "Archived", color: "bg-gray-100 text-gray-500 border-gray-200 dark:bg-zinc-800 dark:text-gray-400 dark:border-zinc-700" },
};

const priorityConfig = {
  [TaskPriority.HIGH]: { label: "High", icon: "🔴" },
  [TaskPriority.MEDIUM]: { label: "Med", icon: "🟡" },
  [TaskPriority.LOW]: { label: "Low", icon: "🔵" },
};

export function TaskCard({ task, onEdit, onAddtime, onMarkDone, onArchive, onDelete }: TaskCardProps) {
  const dueDate = new Date(task.dueDate);
  const isTaskOverdue = isPast(dueDate) && !isToday(dueDate) && task.status !== TaskStatus.COMPLETED && task.status !== TaskStatus.ARCHIVED;
  const isTaskDueToday = isToday(dueDate) && task.status !== TaskStatus.COMPLETED && task.status !== TaskStatus.ARCHIVED;
  const isTaskDueSoon = isTomorrow(dueDate) && task.status !== TaskStatus.COMPLETED && task.status !== TaskStatus.ARCHIVED;

  return (
    <div className={cn(
      "group relative flex flex-col bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl p-4 shadow-sm transition-all hover:shadow-md hover:border-gray-300 dark:hover:border-zinc-700",
      task.status === TaskStatus.ARCHIVED && "opacity-60",
      task.status === TaskStatus.COMPLETED && "opacity-75"
    )}>
      <div className="flex items-start justify-between gap-4 mb-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <Badge variant="outline" className={cn("text-xs font-semibold px-2 py-0.5 shadow-none", statusConfig[task.status].color)}>
              {statusConfig[task.status].label}
            </Badge>
            <Badge variant="secondary" className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 dark:bg-zinc-800 dark:text-gray-300 border-transparent shadow-none font-medium">
              {priorityConfig[task.priority].label} Priority
            </Badge>
            
            {isTaskOverdue && (
              <Badge variant="destructive" className="text-xs px-2 py-0.5 shadow-none font-medium">
                Overdue
              </Badge>
            )}
            {isTaskDueToday && (
              <Badge variant="default" className="text-xs px-2 py-0.5 bg-orange-500 text-white hover:bg-orange-600 border-transparent shadow-none font-medium">
                Due Today
              </Badge>
            )}
            {isTaskDueSoon && (
              <Badge variant="outline" className="text-xs px-2 py-0.5 border-orange-200 text-orange-700 dark:border-orange-500/30 dark:text-orange-400 shadow-none font-medium">
                Due Tomorrow
              </Badge>
            )}
          </div>
          <h3 className={cn(
            "text-base font-semibold text-gray-900 dark:text-gray-100 leading-tight truncate",
            (task.status === TaskStatus.COMPLETED || task.status === TaskStatus.ARCHIVED) && "line-through text-gray-500 dark:text-gray-400"
          )}>
            {task.title}
          </h3>
        </div>
        <div className="flex-shrink-0">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100 -mr-2 -mt-2">
                <MoreVertical className="h-4 w-4" />
                <span className="sr-only">Actions</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              {task.status !== TaskStatus.COMPLETED && task.status !== TaskStatus.ARCHIVED && (
                <>
                  <DropdownMenuItem onClick={() => onMarkDone(task.id)} className="text-emerald-600 dark:text-emerald-400 font-medium">
                    <CheckCircle2 className="mr-2 h-4 w-4" />
                    Mark as Done
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onAddtime(task.id)}>
                    <Clock className="mr-2 h-4 w-4" />
                    Add Time
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                </>
              )}
              <DropdownMenuItem onClick={() => onEdit(task)}>
                <Edit2 className="mr-2 h-4 w-4" />
                Edit Task
              </DropdownMenuItem>
              {task.status !== TaskStatus.ARCHIVED && (
                <DropdownMenuItem onClick={() => onArchive(task.id)}>
                  <ArchiveIcon className="mr-2 h-4 w-4" />
                  Archive
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => onDelete(task.id)} className="text-red-600 dark:text-red-400">
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      
      {task.description && (
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4 line-clamp-2 leading-relaxed">
          {task.description}
        </p>
      )}

      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-gray-100 dark:border-zinc-800/50">
        <div className="flex items-center text-xs text-gray-500 dark:text-gray-400 font-medium">
          <CalendarClock className="mr-1.5 h-3.5 w-3.5" />
          <span className={cn(isTaskOverdue && "text-red-600 dark:text-red-400", isTaskDueToday && "text-orange-600 dark:text-orange-400")}>
            {format(dueDate, "MMM d, h:mm a")}
          </span>
        </div>
        <div className="text-[11px] text-gray-400 dark:text-gray-500">
          Created {format(new Date(task.createdAt), "MMM d")}
        </div>
      </div>
    </div>
  );
}
