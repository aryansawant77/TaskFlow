import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, CalendarClock, Clock, RefreshCw } from 'lucide-react';
import { Card } from '../ui/Card.jsx';
import { Button } from '../ui/Button.jsx';
import { Skeleton } from '../ui/Skeleton.jsx';
import { EmptyState } from '../ui/EmptyState.jsx';
import { PriorityBadge } from '../tasks/PriorityBadge.jsx';
import { ROUTES } from '../../utils/constants.js';
import {
  formatRelativeDeadline,
  formatTaskDateTime,
} from '../../utils/dateUtils.js';

/**
 * Displays up to four upcoming (incomplete, non-overdue) tasks due within 7 days,
 * sorted nearest deadline first, with live task details access and loading/error states.
 */
export const UpcomingDeadlines = ({
  tasks = [],
  now = new Date(),
  isLoading = false,
  isError = false,
  errorMessage = '',
  onRetry = null,
  onViewTask = null,
}) => {
  return (
    <Card className="flex h-full flex-col p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3 border-b border-border pb-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-info-bg text-info">
            <CalendarClock className="h-4 w-4" aria-hidden="true" />
          </span>
          <h2 className="tf-card-heading truncate text-primary-text">
            Upcoming Deadlines
          </h2>
        </div>

        <Link
          to={ROUTES.UPCOMING}
          className="inline-flex shrink-0 items-center gap-1 tf-small-label font-semibold text-brand transition-colors hover:text-brand-hover"
        >
          <span>View All</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-4 flex-1">
        {isLoading ? (
          <div aria-busy="true" aria-label="Loading upcoming deadlines" className="space-y-3">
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
              {errorMessage || 'Unable to load upcoming deadlines.'}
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
            icon={CalendarClock}
            title="No upcoming deadlines"
            description="Incomplete tasks scheduled within the next seven days will appear here."
            className="py-10"
          />
        ) : (
          <div className="space-y-3">
            {tasks.map((task) => {
              const monthLabel = formatTaskDateTime(task.dueDate, 'MMM');
              const dayLabel = formatTaskDateTime(task.dueDate, 'd');
              const fullDateLabel = formatTaskDateTime(task.dueDate, 'MMM d, h:mm a');
              const relativeLabel = formatRelativeDeadline(task.dueDate, now);

              return (
                <div
                  key={task._id}
                  className="flex flex-col gap-3 rounded-[12px] border border-border bg-app/60 px-3.5 py-3 transition-colors hover:bg-hover/60 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {/* Compact Date Block */}
                    <div
                      aria-hidden="true"
                      className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-[10px] border border-border bg-card text-center shadow-xs"
                    >
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-brand leading-none">
                        {monthLabel}
                      </span>
                      <span className="mt-0.5 text-sm font-bold text-primary-text leading-none tabular-nums">
                        {dayLabel}
                      </span>
                    </div>

                    <div className="min-w-0">
                      {onViewTask ? (
                        <button
                          type="button"
                          onClick={() => onViewTask(task)}
                          className="block max-w-full truncate text-left text-sm font-medium text-primary-text transition-colors hover:text-brand cursor-pointer"
                          title={task.title}
                        >
                          {task.title}
                        </button>
                      ) : (
                        <p className="truncate text-sm font-medium text-primary-text">
                          {task.title}
                        </p>
                      )}
                      <p className="mt-0.5 inline-flex items-center gap-1.5 tf-small-label text-muted-text">
                        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{fullDateLabel}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-2.5 sm:justify-end">
                    <span className="rounded-full bg-info-bg px-2.5 py-0.5 text-[11px] font-medium text-info">
                      {relativeLabel}
                    </span>
                    <PriorityBadge priority={task.priority} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Card>
  );
};
