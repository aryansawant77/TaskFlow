import { Link } from 'react-router-dom';
import { ArrowRight, Flag } from 'lucide-react';
import { Card } from '../ui/Card.jsx';
import { ROUTES } from '../../utils/constants.js';

/**
 * Displays pending task priority distribution supported by backend stats:
 * highPriorityPendingTasks vs otherPendingTasks (pendingTasks - highPriorityPendingTasks).
 */
export const PriorityOverview = ({ stats }) => {
  const pendingTasks = stats?.pendingTasks ?? 0;
  const highPriorityPendingTasks = stats?.highPriorityPendingTasks ?? 0;
  const otherPendingTasks = Math.max(0, pendingTasks - highPriorityPendingTasks);

  const highPercent =
    pendingTasks > 0 ? Math.round((highPriorityPendingTasks / pendingTasks) * 100) : 0;
  const otherPercent =
    pendingTasks > 0 ? Math.max(0, 100 - highPercent) : 0;

  return (
    <Card className="flex h-full flex-col p-5 sm:p-6">
      <div className="flex items-center gap-2.5 border-b border-border pb-4">
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-danger-bg text-danger">
          <Flag className="h-4 w-4" aria-hidden="true" />
        </span>
        <div>
          <h2 className="tf-card-heading text-primary-text">Priority Overview</h2>
          <p className="tf-small-label text-muted-text">Pending task focus</p>
        </div>
      </div>

      <div className="my-5 space-y-4">
        {/* Horizontal Stacked Bar */}
        <div>
          <div className="mb-2 flex items-center justify-between tf-small-label text-secondary-text">
            <span>High vs. Other Pending</span>
            <span className="tabular-nums font-medium">{pendingTasks} total pending</span>
          </div>

          <div
            role="img"
            aria-label={`${highPriorityPendingTasks} high priority pending and ${otherPendingTasks} other pending out of ${pendingTasks} pending tasks`}
            className="flex h-3 w-full overflow-hidden rounded-full bg-border"
          >
            {pendingTasks > 0 && (
              <>
                <div
                  style={{ width: `${highPercent}%` }}
                  className="h-full bg-danger transition-all duration-300"
                />
                <div
                  style={{ width: `${otherPercent}%` }}
                  className="h-full bg-brand transition-all duration-300"
                />
              </>
            )}
          </div>
        </div>

        {/* Breakdown Rows */}
        <div className="space-y-2.5 rounded-[12px] border border-border bg-app/60 p-3.5">
          <div className="flex items-center justify-between text-sm">
            <span className="inline-flex items-center gap-2 text-secondary-text">
              <span className="h-2.5 w-2.5 rounded-full bg-danger" aria-hidden="true" />
              High Priority
            </span>
            <span className="font-semibold text-primary-text tabular-nums">
              {highPriorityPendingTasks}
            </span>
          </div>

          <div className="flex items-center justify-between text-sm">
            <span className="inline-flex items-center gap-2 text-secondary-text">
              <span className="h-2.5 w-2.5 rounded-full bg-brand" aria-hidden="true" />
              Other Pending
            </span>
            <span className="font-semibold text-primary-text tabular-nums">
              {otherPendingTasks}
            </span>
          </div>

          <div className="flex items-center justify-between border-t border-border pt-2.5 text-sm">
            <span className="font-medium text-primary-text">Total Pending</span>
            <span className="font-bold text-primary-text tabular-nums">
              {pendingTasks}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-auto border-t border-border pt-4">
        <Link
          to={`${ROUTES.TASKS}?status=pending&priority=high`}
          className="inline-flex items-center gap-1.5 tf-small-label font-semibold text-brand transition-colors hover:text-brand-hover"
        >
          <span>View high-priority tasks</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </Card>
  );
};
