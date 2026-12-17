import { AlertCircle, CheckCircle2, Clock, ListTodo, RefreshCw } from 'lucide-react';
import { Skeleton } from '../ui/Skeleton.jsx';
import { Button } from '../ui/Button.jsx';

/**
 * Compact personal task statistics summary with completion progress bar,
 * synchronized dynamically with the shared GET /api/tasks/stats cache.
 */
export const ProfileStatistics = ({
  stats = null,
  isLoading = false,
  isError = false,
  onRetry = null,
}) => {
  if (isLoading) {
    return (
      <div aria-busy="true" aria-label="Loading task summary" className="border-t border-border pt-5 space-y-3">
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-4 w-10" />
        </div>
        <Skeleton rounded="rounded-full" className="h-2 w-full" />
        <div className="grid grid-cols-3 gap-2.5 pt-1">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      </div>
    );
  }

  if (isError || !stats) {
    return (
      <div className="border-t border-border pt-5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 tf-small-label text-muted-text">
            <AlertCircle className="h-3.5 w-3.5 text-danger" aria-hidden="true" />
            <span>Task statistics unavailable.</span>
          </span>
          {onRetry && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              leftIcon={<RefreshCw className="h-3 w-3" />}
              onClick={onRetry}
            >
              Retry
            </Button>
          )}
        </div>
      </div>
    );
  }

  const totalTasks = Number.isFinite(stats.totalTasks) ? Math.max(0, stats.totalTasks) : 0;
  const completedTasks = Number.isFinite(stats.completedTasks)
    ? Math.max(0, Math.min(totalTasks, stats.completedTasks))
    : 0;
  const pendingTasks = Number.isFinite(stats.pendingTasks)
    ? Math.max(0, stats.pendingTasks)
    : Math.max(0, totalTasks - completedTasks);

  const rawPercentage =
    totalTasks > 0
      ? Number.isFinite(stats.completionPercentage)
        ? stats.completionPercentage
        : Math.round((completedTasks / totalTasks) * 100)
      : 0;
  const completionPercentage = Math.max(0, Math.min(100, Math.round(rawPercentage)));

  return (
    <div className="border-t border-border pt-5">
      <div className="flex items-center justify-between gap-2">
        <span className="tf-secondary-text font-medium text-primary-text">
          Completion Progress
        </span>
        <span className="text-sm font-semibold tabular-nums text-brand">
          {completionPercentage}%
        </span>
      </div>

      {/* Horizontal Progress Bar */}
      <div
        className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-hover"
        role="progressbar"
        aria-valuenow={completionPercentage}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Personal task completion progress"
      >
        <div
          className="h-full rounded-full bg-brand transition-[width] duration-300 ease-out"
          style={{ width: `${completionPercentage}%` }}
        />
      </div>

      {/* Compact Metric Breakdown */}
      <dl className="mt-4 grid grid-cols-3 gap-2.5">
        <div className="rounded-[12px] border border-border bg-app/70 px-3 py-2.5 text-center">
          <dt className="flex items-center justify-center gap-1 tf-small-label text-muted-text">
            <ListTodo className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
            <span>Total</span>
          </dt>
          <dd className="mt-1 text-base font-semibold tabular-nums text-primary-text">
            {totalTasks}
          </dd>
        </div>

        <div className="rounded-[12px] border border-border bg-app/70 px-3 py-2.5 text-center">
          <dt className="flex items-center justify-center gap-1 tf-small-label text-muted-text">
            <CheckCircle2 className="h-3.5 w-3.5 text-success" aria-hidden="true" />
            <span>Completed</span>
          </dt>
          <dd className="mt-1 text-base font-semibold tabular-nums text-primary-text">
            {completedTasks}
          </dd>
        </div>

        <div className="rounded-[12px] border border-border bg-app/70 px-3 py-2.5 text-center">
          <dt className="flex items-center justify-center gap-1 tf-small-label text-muted-text">
            <Clock className="h-3.5 w-3.5 text-warning" aria-hidden="true" />
            <span>Pending</span>
          </dt>
          <dd className="mt-1 text-base font-semibold tabular-nums text-primary-text">
            {pendingTasks}
          </dd>
        </div>
      </dl>
    </div>
  );
};
