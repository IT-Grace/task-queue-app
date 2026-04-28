import cron from "node-cron";
import { lt, and, notInArray, inArray, isNull } from "drizzle-orm";
import { db, tasksTable, notificationsTable } from "@workspace/db";
import { logger } from "../lib/logger";

export function startCronJobs(): void {
  // Every 5 minutes: archive overdue incomplete tasks
  cron.schedule("*/5 * * * *", async () => {
    try {
      const now = new Date();

      const overdueTasks = await db
        .select()
        .from(tasksTable)
        .where(
          and(
            lt(tasksTable.dueDate, now),
            notInArray(tasksTable.status, ["COMPLETED", "ARCHIVED"]),
          ),
        );

      if (overdueTasks.length > 0) {
        const overdueIds = overdueTasks.map((t) => t.id);

        await db
          .update(tasksTable)
          .set({ status: "ARCHIVED", archivedAt: now })
          .where(inArray(tasksTable.id, overdueIds));

        for (const task of overdueTasks) {
          await db.insert(notificationsTable).values({
            taskId: task.id,
            message: `Task "${task.title}" was automatically archived because it passed its due date.`,
            type: "auto-archive",
          });
        }

        logger.info({ count: overdueTasks.length }, "Auto-archived overdue tasks");
      }
    } catch (err) {
      logger.error({ err }, "Error in archive cron job");
    }
  });

  // Daily at 8am: identify tasks due today
  cron.schedule("0 8 * * *", async () => {
    try {
      const now = new Date();
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
      const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

      const dueTodayTasks = await db
        .select()
        .from(tasksTable)
        .where(
          and(
            and(
              lt(tasksTable.dueDate, endOfToday),
              and(
                notInArray(tasksTable.status, ["COMPLETED", "ARCHIVED"]),
              ),
            ),
          ),
        );

      for (const task of dueTodayTasks) {
        await db.insert(notificationsTable).values({
          taskId: task.id,
          message: `Task "${task.title}" is due today at ${task.dueDate.toLocaleTimeString()}.`,
          type: "due-today",
        });
      }

      logger.info({ count: dueTodayTasks.length }, "Daily due-today notifications created");
    } catch (err) {
      logger.error({ err }, "Error in daily due-today cron job");
    }
  });

  logger.info("Cron jobs started");
}
