import { Router, IRouter } from "express";
import { sql, eq, and, lt, gte } from "drizzle-orm";
import { db, tasksTable } from "@workspace/db";
import { requireAuth } from "../middlewares/auth";

const router: IRouter = Router();

router.get("/dashboard/summary", requireAuth, async (req, res): Promise<void> => {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

  const allTasks = await db.select().from(tasksTable);

  let total = 0;
  let priority = 0;
  let urgent = 0;
  let ready = 0;
  let open = 0;
  let archived = 0;
  let completed = 0;
  let overdue = 0;
  let dueToday = 0;

  for (const task of allTasks) {
    total++;
    const due = new Date(task.dueDate);

    if (task.status === "COMPLETED") {
      completed++;
    } else if (task.status === "ARCHIVED") {
      archived++;
    } else if (task.status === "PRIORITY") {
      priority++;
    } else if (task.status === "URGENT") {
      urgent++;
    } else if (task.status === "READY") {
      ready++;
    } else {
      open++;
    }

    if (task.status !== "COMPLETED" && due < now) {
      overdue++;
    }

    if (due >= startOfToday && due <= endOfToday) {
      dueToday++;
    }
  }

  res.json({ total, priority, urgent, ready, open, archived, completed, overdue, dueToday });
});

export default router;
