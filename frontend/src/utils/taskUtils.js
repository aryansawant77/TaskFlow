import { DEFAULT_TIMEZONE } from './constants.js';
import { getTodayBoundsMs } from './dateUtils.js';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export const TASK_VIEW_STORAGE_KEY = 'taskflow-task-view';

export const VIEW_MODES = {
  LIST: 'list',
  GRID: 'grid',
};

/**
 * Completed tasks are never considered overdue.
 */
export const isTaskOverdue = (task, now = new Date()) => {
  if (!task || task.isCompleted) return false;
  return new Date(task.dueDate).getTime() < now.getTime();
};

/**
 * Upcoming tasks are incomplete tasks due from now through the next 7 days.
 */
export const isTaskUpcoming = (task, now = new Date()) => {
  if (!task || task.isCompleted) return false;
  const dueMs = new Date(task.dueDate).getTime();
  const nowMs = now.getTime();
  return dueMs >= nowMs && dueMs <= nowMs + SEVEN_DAYS_MS;
};

/**
 * Evaluates whether a task's dueDate falls within today in Asia/Kolkata.
 */
export const isTaskDueToday = (
  task,
  now = new Date(),
  timeZone = DEFAULT_TIMEZONE
) => {
  if (!task) return false;
  const dueMs = new Date(task.dueDate).getTime();
  const { startMs, endMs } = getTodayBoundsMs(now, timeZone);
  return dueMs >= startMs && dueMs < endMs;
};

/**
 * Computes the dynamic display status matching backend semantics.
 */
export const getTaskStatus = (task, now = new Date()) => {
  if (!task) return 'pending';
  if (task.isCompleted) return 'completed';
  if (isTaskOverdue(task, now)) return 'overdue';
  if (isTaskUpcoming(task, now)) return 'upcoming';
  return 'pending';
};

/**
 * Filters and sorts tasks cleanly for each sidebar category view.
 */
export const filterTasksByCategory = (
  tasks = [],
  category = 'all',
  now = new Date()
) => {
  if (category === 'today') {
    return tasks
      .filter((t) => isTaskDueToday(t, now))
      .sort((a, b) => {
        if (a.isCompleted !== b.isCompleted) return a.isCompleted ? 1 : -1;
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      });
  }

  if (category === 'upcoming') {
    return tasks
      .filter((t) => isTaskUpcoming(t, now))
      .sort(
        (a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
      );
  }

  if (category === 'pending') {
    return tasks
      .filter((t) => !t.isCompleted)
      .sort(
        (a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
      );
  }

  if (category === 'completed') {
    return tasks
      .filter((t) => t.isCompleted)
      .sort(
        (a, b) =>
          new Date(b.completedAt || b.updatedAt || b.dueDate).getTime() -
          new Date(a.completedAt || a.updatedAt || a.dueDate).getTime()
      );
  }

  if (category === 'overdue') {
    return tasks
      .filter((t) => isTaskOverdue(t, now))
      .sort(
        (a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
      );
  }

  // 'all' — newest created first
  return [...tasks].sort(
    (a, b) =>
      new Date(b.createdAt || b.dueDate).getTime() -
      new Date(a.createdAt || a.dueDate).getTime()
  );
};
