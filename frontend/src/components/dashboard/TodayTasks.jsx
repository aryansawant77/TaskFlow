import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, CalendarDays, CircleCheck, RefreshCw } from 'lucide-react';
import { Card } from '../ui/Card.jsx';
import { Badge } from '../ui/Badge.jsx';
import { Button } from '../ui/Button.jsx';
import { Skeleton } from '../ui/Skeleton.jsx';
import { EmptyState } from '../ui/EmptyState.jsx';
import { DashboardTaskItem } from './DashboardTaskItem.jsx';
import { ROUTES } from '../../utils/constants.js';

/**
 * Today's Tasks dashboard panel showing up to five tasks due today
 * with backend pending / total count badge, loading/error states, and live actions.
 */
export const TodayTasks = ({
  tasks = [],
  pendingTodayCount = 0,
  totalTodayCount = 0,
  pendingTaskIds = [],
  isLoading = false,
  isError = false,
  errorMessage = '',
  onRetry = null,
  onToggleComplete,
  onViewTask,
  onEditTask,
  onDeleteTask,
}) => {
  const displayTotal = totalTodayCount || tasks.length;

  return (
    <Card className="flex h-full flex-col p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-brand-light text-brand">
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
          </span>
          <h2 className="tf-card-heading truncate text-primary-text">
            Today&apos;s Tasks
          </h2>
          {!isLoading && !isError && (
            <Badge variant="indigo" className="tabular-nums">
              {pendingTodayCount} pending / {displayTotal} total
            </Badge>
          )}
        </div>

        <Link
          to={ROUTES.TODAY}
          className="inline-flex shrink-0 items-center gap-1 tf-small-label font-semibold text-brand transition-colors hover:text-brand-hover"
        >
          <span>View All</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-4 flex-1">
        {isLoading ? (
          <div aria-busy="true" aria-label="Loading today's tasks" className="space-y-2.5">
            {[1, 2, 3].map((row) => (
              <Skeleton key={row} className="h-14 w-full rounded-[12px]" />
            ))}
          </div>
        ) : isError ? (
          <div
            role="alert"
            className="flex flex-col items-center justify-center rounded-[12px] border border-danger/25 bg-danger-bg px-4 py-8 text-center"
          >
            <AlertCircle className="h-6 w-6 text-danger" aria-hidden="true" />
            <p className="mt-2 tf-secondary-text font-medium text-primary-text">
              {errorMessage || "Unable to load today's tasks."}
            </p>
            {onRetry && (
              <Button
                variant="outline"
                size="sm"
                className="mt-3"
                leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                onClick={onRetry}
              >
                Retry
              </Button>
            )}
          </div>
        ) : tasks.length === 0 ? (
          <EmptyState
            icon={CircleCheck}
            title="You're all caught up for today."
            description="No tasks are scheduled for today. Check upcoming deadlines or add a new task."
            className="py-10"
          />
        ) : (
          <div className="space-y-2.5">
            {tasks.map((task) => (
              <DashboardTaskItem
                key={task._id}
                task={task}
                isPending={pendingTaskIds.includes(task._id)}
                onToggleComplete={onToggleComplete}
                onViewTask={onViewTask}
                onEditTask={onEditTask}
                onDeleteTask={onDeleteTask}
              />
            ))}
          </div>
        )}
      </div>
    </Card>
  );
};
