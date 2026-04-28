import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { 
  useGetDashboardSummary, 
  useListTasks, 
  useCreateTask,
  useUpdateTask,
  useDeleteTask,
  useMarkTaskDone,
  useArchiveTask,
  useAddTimeToTask,
  getGetDashboardSummaryQueryKey,
  getListTasksQueryKey
} from "@workspace/api-client-react";
import { Task, TaskStatus, TaskPriority, ListTasksSortBy, ListTasksSortOrder } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Search, Plus, ArrowUpDown, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

import { TaskCard } from "@/components/task-card";
import { TaskFormDialog } from "@/components/task-form-dialog";
import { AddTimeDialog } from "@/components/add-time-dialog";
import { DashboardSummaryCards } from "@/components/dashboard-summary";

type TabValue = "ALL" | TaskStatus;

export default function Dashboard() {
  const { user, logout } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Filters and state
  const [activeTab, setActiveTab] = useState<TabValue>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | "ALL">("ALL");
  const [sortBy, setSortBy] = useState<ListTasksSortBy>("dueDate");
  const [sortOrder, setSortOrder] = useState<ListTasksSortOrder>("asc");

  // Dialogs state
  const [isTaskFormOpen, setIsTaskFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  
  const [isAddTimeOpen, setIsAddTimeOpen] = useState(false);
  const [addTimeTaskId, setAddTimeTaskId] = useState<number | null>(null);
  
  const [isDeleteAlertOpen, setIsDeleteAlertOpen] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState<number | null>(null);

  // Queries
  const { data: summary, isLoading: isLoadingSummary } = useGetDashboardSummary();
  
  const listParams = {
    ...(activeTab !== "ALL" ? { status: activeTab as TaskStatus } : {}),
    ...(priorityFilter !== "ALL" ? { priority: priorityFilter as TaskPriority } : {}),
    ...(searchQuery ? { search: searchQuery } : {}),
    sortBy,
    sortOrder,
  };
  
  const { data: tasks, isLoading: isLoadingTasks } = useListTasks(listParams);

  // Mutations
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();
  const markDone = useMarkTaskDone();
  const archiveTask = useArchiveTask();
  const addTime = useAddTimeToTask();

  const invalidateQueries = () => {
    queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
  };

  // Handlers
  const handleCreateOrUpdateTask = (data: any) => {
    if (editingTask) {
      updateTask.mutate({ id: editingTask.id, data }, {
        onSuccess: () => {
          toast({ title: "Task updated successfully" });
          setIsTaskFormOpen(false);
          invalidateQueries();
        }
      });
    } else {
      createTask.mutate({ data }, {
        onSuccess: () => {
          toast({ title: "Task created successfully" });
          setIsTaskFormOpen(false);
          invalidateQueries();
        }
      });
    }
  };

  const handleMarkDone = (id: number) => {
    markDone.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "Task marked as done" });
        invalidateQueries();
      }
    });
  };

  const handleArchive = (id: number) => {
    archiveTask.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "Task archived" });
        invalidateQueries();
      }
    });
  };

  const handleDelete = () => {
    if (!taskToDelete) return;
    deleteTask.mutate({ id: taskToDelete }, {
      onSuccess: () => {
        toast({ title: "Task deleted" });
        setIsDeleteAlertOpen(false);
        invalidateQueries();
      }
    });
  };

  const handleAddTime = (id: number, data: { hours?: number; newDueDate?: string }) => {
    addTime.mutate({ id, data }, {
      onSuccess: () => {
        toast({ title: "Task deadline extended" });
        setIsAddTimeOpen(false);
        invalidateQueries();
      }
    });
  };

  const openEdit = (task: Task) => {
    setEditingTask(task);
    setIsTaskFormOpen(true);
  };

  const openCreate = () => {
    setEditingTask(null);
    setIsTaskFormOpen(true);
  };

  const openAddTime = (id: number) => {
    setAddTimeTaskId(id);
    setIsAddTimeOpen(true);
  };

  const openDelete = (id: number) => {
    setTaskToDelete(id);
    setIsDeleteAlertOpen(true);
  };

  const toggleSortOrder = () => {
    setSortOrder(prev => prev === "asc" ? "desc" : "asc");
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-zinc-950">
      <header className="bg-white dark:bg-zinc-900 border-b border-gray-200 dark:border-zinc-800 px-6 py-3 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 bg-primary rounded-lg flex items-center justify-center shadow-sm">
            <span className="text-primary-foreground font-bold text-sm tracking-tight">TQ</span>
          </div>
          <h1 className="text-lg font-semibold text-gray-900 dark:text-white hidden sm:block">Task Queue</h1>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex flex-col items-end">
            <span className="text-sm font-medium text-gray-900 dark:text-white leading-none">{user?.name}</span>
            <span className="text-xs text-gray-500 dark:text-gray-400 mt-1">{user?.email}</span>
          </div>
          <Button variant="outline" size="sm" onClick={() => logout()} data-testid="button-logout" className="h-8">
            Log out
          </Button>
        </div>
      </header>
      
      <main className="flex-1 p-6 max-w-7xl mx-auto w-full">
        <DashboardSummaryCards summary={summary} isLoading={isLoadingSummary} />

        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as TabValue)} className="w-full md:w-auto overflow-x-auto pb-1">
            <TabsList className="h-10">
              <TabsTrigger value="ALL">All</TabsTrigger>
              <TabsTrigger value="PRIORITY" className="text-red-600 dark:text-red-400 data-[state=active]:text-red-700 data-[state=active]:dark:text-red-300">Priority</TabsTrigger>
              <TabsTrigger value="URGENT" className="text-amber-600 dark:text-amber-400 data-[state=active]:text-amber-700 data-[state=active]:dark:text-amber-300">Urgent</TabsTrigger>
              <TabsTrigger value="READY" className="text-emerald-600 dark:text-emerald-400 data-[state=active]:text-emerald-700 data-[state=active]:dark:text-emerald-300">Ready</TabsTrigger>
              <TabsTrigger value="OPEN">Open</TabsTrigger>
              <TabsTrigger value="COMPLETED" className="text-blue-600 dark:text-blue-400 data-[state=active]:text-blue-700 data-[state=active]:dark:text-blue-300">Completed</TabsTrigger>
              <TabsTrigger value="ARCHIVED" className="text-gray-500">Archived</TabsTrigger>
            </TabsList>
          </Tabs>

          <Button onClick={openCreate} className="w-full md:w-auto shadow-sm" data-testid="btn-create-task">
            <Plus className="mr-2 w-4 h-4" />
            New Task
          </Button>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl p-4 mb-6 flex flex-col sm:flex-row items-center gap-4 shadow-sm">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input 
              placeholder="Search tasks..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-10"
              data-testid="input-search"
            />
          </div>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <Select value={priorityFilter} onValueChange={(v) => setPriorityFilter(v as any)}>
              <SelectTrigger className="w-[140px] h-10">
                <SelectValue placeholder="Priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Priorities</SelectItem>
                <SelectItem value="HIGH">High</SelectItem>
                <SelectItem value="MEDIUM">Medium</SelectItem>
                <SelectItem value="LOW">Low</SelectItem>
              </SelectContent>
            </Select>

            <Select value={sortBy} onValueChange={(v) => setSortBy(v as any)}>
              <SelectTrigger className="w-[140px] h-10">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="dueDate">Due Date</SelectItem>
                <SelectItem value="createdAt">Created At</SelectItem>
                <SelectItem value="priority">Priority</SelectItem>
              </SelectContent>
            </Select>

            <Button variant="outline" size="icon" className="h-10 w-10 shrink-0" onClick={toggleSortOrder} title={`Sort ${sortOrder === "asc" ? "Ascending" : "Descending"}`}>
              <ArrowUpDown className={cn("h-4 w-4 transition-transform", sortOrder === "desc" && "rotate-180")} />
            </Button>
          </div>
        </div>

        {/* Task List */}
        {isLoadingTasks ? (
          <div className="flex flex-col items-center justify-center py-20 text-gray-400">
            <Loader2 className="w-8 h-8 animate-spin mb-4" />
            <p>Loading tasks...</p>
          </div>
        ) : tasks?.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 border-dashed rounded-xl">
            <div className="w-16 h-16 bg-gray-100 dark:bg-zinc-800 rounded-full flex items-center justify-center mb-4">
              <Inbox className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-1">No tasks found</h3>
            <p className="text-gray-500 dark:text-gray-400 text-center max-w-sm mb-6">
              {searchQuery || priorityFilter !== "ALL" || activeTab !== "ALL" 
                ? "Try adjusting your filters to find what you're looking for."
                : "You're all caught up! Create a new task to get started."}
            </p>
            {(searchQuery || priorityFilter !== "ALL" || activeTab !== "ALL") ? (
              <Button variant="outline" onClick={() => {
                setSearchQuery("");
                setPriorityFilter("ALL");
                setActiveTab("ALL");
              }}>
                Clear Filters
              </Button>
            ) : (
              <Button onClick={openCreate}>Create Task</Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {tasks?.map(task => (
              <TaskCard 
                key={task.id}
                task={task}
                onEdit={openEdit}
                onAddtime={(id) => openAddTime(id)}
                onMarkDone={handleMarkDone}
                onArchive={handleArchive}
                onDelete={openDelete}
              />
            ))}
          </div>
        )}
      </main>

      {/* Dialogs */}
      <TaskFormDialog 
        open={isTaskFormOpen} 
        onOpenChange={setIsTaskFormOpen}
        task={editingTask}
        onSubmit={handleCreateOrUpdateTask}
        isLoading={createTask.isPending || updateTask.isPending}
      />

      <AddTimeDialog
        open={isAddTimeOpen}
        onOpenChange={setIsAddTimeOpen}
        taskId={addTimeTaskId}
        onSubmit={(id, data) => handleAddTime(id, data)}
        isLoading={addTime.isPending}
      />

      <AlertDialog open={isDeleteAlertOpen} onOpenChange={setIsDeleteAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the task and remove its data from our servers.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteTask.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} disabled={deleteTask.isPending} className="bg-red-600 hover:bg-red-700 text-white">
              {deleteTask.isPending ? "Deleting..." : "Delete Task"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
