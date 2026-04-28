import { Router, IRouter } from "express";
import { eq, and, or, ilike, asc, desc } from "drizzle-orm";
import { db, tasksTable } from "@workspace/db";
import {
  ListTasksQueryParams,
  CreateTaskBody,
  GetTaskParams,
  UpdateTaskParams,
  UpdateTaskBody,
  DeleteTaskParams,
  MarkTaskDoneParams,
  ArchiveTaskParams,
  AddTimeToTaskParams,
  AddTimeToTaskBody,
} from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";

const router: IRouter = Router();

function computeDisplayStatus(
  task: typeof tasksTable.$inferSelect,
): "PRIORITY" | "URGENT" | "READY" | "OPEN" | "COMPLETED" | "ARCHIVED" {
  if (task.status === "COMPLETED") return "COMPLETED";
  if (task.status === "ARCHIVED") return "ARCHIVED";

  const now = new Date();
  const due = new Date(task.dueDate);

  if (due <= now) return "ARCHIVED";

  const msUntilDue = due.getTime() - now.getTime();
  const hoursUntilDue = msUntilDue / (1000 * 60 * 60);

  if (task.priority === "HIGH" || hoursUntilDue <= 2) return "PRIORITY";
  if (hoursUntilDue <= 24) return "URGENT";
  if (hoursUntilDue <= 7 * 24) return "READY";
  return "OPEN";
}

router.get("/tasks", requireAuth, async (req, res): Promise<void> => {
  const parsed = ListTasksQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { status, priority, search, sortBy, sortOrder } = parsed.data;

  let query = db.select().from(tasksTable).$dynamic();

  const conditions: ReturnType<typeof eq>[] = [];

  if (status) {
    conditions.push(eq(tasksTable.status, status));
  }

  if (priority) {
    conditions.push(eq(tasksTable.priority, priority));
  }

  if (search) {
    conditions.push(
      or(
        ilike(tasksTable.title, `%${search}%`),
        ilike(tasksTable.description, `%${search}%`),
      ) as ReturnType<typeof eq>,
    );
  }

  if (conditions.length > 0) {
    query = query.where(and(...conditions));
  }

  const orderColumn =
    sortBy === "priority"
      ? tasksTable.priority
      : sortBy === "updatedAt"
        ? tasksTable.updatedAt
        : sortBy === "createdAt"
          ? tasksTable.createdAt
          : tasksTable.dueDate;

  query = query.orderBy(sortOrder === "desc" ? desc(orderColumn) : asc(orderColumn));

  const tasks = await query;
  res.json(tasks);
});

router.post("/tasks", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateTaskBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { title, description, priority, dueDate } = parsed.data;

  const now = new Date();
  const due = new Date(dueDate);
  const hoursUntilDue = (due.getTime() - now.getTime()) / (1000 * 60 * 60);

  let status: "OPEN" | "READY" | "URGENT" | "PRIORITY" = "OPEN";
  if (priority === "HIGH" || hoursUntilDue <= 2) status = "PRIORITY";
  else if (hoursUntilDue <= 24) status = "URGENT";
  else if (hoursUntilDue <= 7 * 24) status = "READY";

  const [task] = await db
    .insert(tasksTable)
    .values({
      title,
      description: description ?? null,
      priority,
      dueDate: due,
      status,
    })
    .returning();

  res.status(201).json(task);
});

router.get("/tasks/:id", requireAuth, async (req, res): Promise<void> => {
  const params = GetTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [task] = await db
    .select()
    .from(tasksTable)
    .where(eq(tasksTable.id, params.data.id));

  if (!task) {
    res.status(404).json({ error: "Task not found" });
    return;
  }

  res.json(task);
});

router.put("/tasks/:id", requireAuth, async (req, res): Promise<void> => {
  const params = UpdateTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateTaskBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Partial<typeof tasksTable.$inferInsert> = {};

  if (parsed.data.title !== undefined) updateData.title = parsed.data.title;
  if (parsed.data.description !== undefined) updateData.description = parsed.data.description ?? null;
  if (parsed.data.priority !== undefined) updateData.priority = parsed.data.priority;
  if (parsed.data.dueDate !== undefined) updateData.dueDate = new Date(parsed.data.dueDate);
  if (parsed.data.status !== undefined) updateData.status = parsed.data.status;

  if (updateData.dueDate || updateData.priority) {
    const [existing] = await db.select().from(tasksTable).where(eq(tasksTable.id, params.data.id));
    if (existing && existing.status !== "COMPLETED" && existing.status !== "ARCHIVED") {
      const due = updateData.dueDate || existing.dueDate;
      const prio = updateData.priority || existing.priority;
      const now = new Date();
      const hoursUntilDue = (due.getTime() - now.getTime()) / (1000 * 60 * 60);

      if (hoursUntilDue <= 0) {
        updateData.status = "ARCHIVED";
      } else if (prio === "HIGH" || hoursUntilDue <= 2) {
        updateData.status = "PRIORITY";
      } else if (hoursUntilDue <= 24) {
        updateData.status = "URGENT";
      } else if (hoursUntilDue <= 7 * 24) {
        updateData.status = "READY";
      } else {
        updateData.status = "OPEN";
      }
    }
  }

  const [task] = await db
    .update(tasksTable)
    .set(updateData)
    .where(eq(tasksTable.id, params.data.id))
    .returning();

  if (!task) {
    res.status(404).json({ error: "Task not found" });
    return;
  }

  res.json(task);
});

router.delete("/tasks/:id", requireAuth, async (req, res): Promise<void> => {
  const params = DeleteTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [task] = await db
    .delete(tasksTable)
    .where(eq(tasksTable.id, params.data.id))
    .returning();

  if (!task) {
    res.status(404).json({ error: "Task not found" });
    return;
  }

  res.sendStatus(204);
});

router.patch("/tasks/:id/done", requireAuth, async (req, res): Promise<void> => {
  const params = MarkTaskDoneParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [task] = await db
    .update(tasksTable)
    .set({ status: "COMPLETED", completedAt: new Date() })
    .where(eq(tasksTable.id, params.data.id))
    .returning();

  if (!task) {
    res.status(404).json({ error: "Task not found" });
    return;
  }

  res.json(task);
});

router.patch("/tasks/:id/archive", requireAuth, async (req, res): Promise<void> => {
  const params = ArchiveTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [task] = await db
    .update(tasksTable)
    .set({ status: "ARCHIVED", archivedAt: new Date() })
    .where(eq(tasksTable.id, params.data.id))
    .returning();

  if (!task) {
    res.status(404).json({ error: "Task not found" });
    return;
  }

  res.json(task);
});

router.patch("/tasks/:id/add-time", requireAuth, async (req, res): Promise<void> => {
  const params = AddTimeToTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = AddTimeToTaskBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [existing] = await db
    .select()
    .from(tasksTable)
    .where(eq(tasksTable.id, params.data.id));

  if (!existing) {
    res.status(404).json({ error: "Task not found" });
    return;
  }

  let newDueDate: Date;

  if (parsed.data.newDueDate) {
    newDueDate = new Date(parsed.data.newDueDate);
  } else if (parsed.data.hours) {
    newDueDate = new Date(existing.dueDate);
    newDueDate.setHours(newDueDate.getHours() + parsed.data.hours);
  } else {
    res.status(400).json({ error: "Provide either hours or newDueDate" });
    return;
  }

  const now = new Date();
  const hoursUntilDue = (newDueDate.getTime() - now.getTime()) / (1000 * 60 * 60);

  let newStatus: typeof existing.status = existing.status;
  if (existing.status !== "COMPLETED") {
    if (hoursUntilDue <= 0) newStatus = "ARCHIVED";
    else if (existing.priority === "HIGH" || hoursUntilDue <= 2) newStatus = "PRIORITY";
    else if (hoursUntilDue <= 24) newStatus = "URGENT";
    else if (hoursUntilDue <= 7 * 24) newStatus = "READY";
    else newStatus = "OPEN";
  }

  const [task] = await db
    .update(tasksTable)
    .set({
      dueDate: newDueDate,
      status: newStatus,
      archivedAt: newStatus === "ARCHIVED" ? now : null,
    })
    .where(eq(tasksTable.id, params.data.id))
    .returning();

  res.json(task);
});

export default router;
