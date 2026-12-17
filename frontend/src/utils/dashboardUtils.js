/**
 * Formats the WelcomeHeader subtitle strictly from backend stats.todayTasks.
 */
export const getTodayGreetingSubtitle = (stats) => {
  if (!stats) {
    return 'Overview of your personal workspace.';
  }

  const todayCount = Number.isFinite(stats.todayTasks) ? stats.todayTasks : 0;
  if (todayCount <= 0) {
    return "You're all caught up for today.";
  }
  if (todayCount === 1) {
    return 'You have 1 task remaining today.';
  }
  return `You have ${todayCount} tasks remaining today.`;
};

/**
 * Maps GET /api/tasks/stats data into Sidebar navigation count badges.
 */
export const mapStatsToSidebarCounts = (stats) => {
  if (!stats) return {};
  return {
    all: stats.totalTasks ?? 0,
    today: stats.todayTasks ?? 0,
    upcoming: stats.upcomingTasks ?? 0,
    pending: stats.pendingTasks ?? 0,
    completed: stats.completedTasks ?? 0,
    overdue: stats.overdueTasks ?? 0,
  };
};

/**
 * Computes non-negative Priority Overview counts strictly from backend stats.
 */
export const computePriorityDistribution = (stats) => {
  const pendingTasks = Math.max(0, Number(stats?.pendingTasks) || 0);
  const highPriorityPendingTasks = Math.min(
    pendingTasks,
    Math.max(0, Number(stats?.highPriorityPendingTasks) || 0)
  );
  const otherPendingTasks = Math.max(0, pendingTasks - highPriorityPendingTasks);

  return {
    pendingTasks,
    highPriorityPendingTasks,
    otherPendingTasks,
  };
};
