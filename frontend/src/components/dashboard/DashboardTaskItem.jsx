import { Clock } from 'lucide-react';
import { PriorityBadge } from '../tasks/PriorityBadge.jsx';
import { TaskCheckbox } from '../tasks/TaskCheckbox.jsx';
import { TaskActionsMenu } from '../tasks/TaskActionsMenu.jsx';
import { formatTaskDateTime } from '../../utils/dateUtils.js';
import { cn } from '../../utils/cn.js';

/**
 * Interactive task row inside Today's Tasks reusing TaskCheckbox and TaskActionsMenu.
 */
export const DashboardTaskItem = ({
  task,
  isPending = false,
  onToggleComplete,
  onViewTask,
  onEditTask,
  onDeleteTask,
}) => {
  const dueTime = formatTaskDateTime(task.dueDate, 'h:mm a');

  return (
    <div className="group flex items-start justify-between gap-3 rounded-[12px] border border-border bg-app/60 px-3.5 py-3 transition-colors duration-150 hover:bg-hover/60">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <div className="pt-0.5">
          <TaskCheckbox
            isCompleted={task.isCompleted}
            taskTitle={task.title}
            disabled={isPending}
            onToggle={() => onToggleComplete?.(task)}
          />
        </div>

        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => onViewTask?.(task)}
            className={cn(
              'block max-w-full text-left text-sm font-medium leading-snug transition-colors hover:text-brand cursor-pointer break-words',
              task.isCompleted
                ? 'text-muted-text line-through'
                : 'text-primary-text'
            )}
          >
            {task.title}
          </button>

          {task.description && (
            <p className="mt-1 truncate tf-secondary-text text-secondary-text">
              {task.description}
            </p>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-2.5 sm:hidden">
            <PriorityBadge priority={task.priority} />
            <span className="inline-flex items-center gap-1 tf-small-label text-muted-text">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {dueTime}
            </span>
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2.5">
        <div className="hidden sm:flex items-center gap-2.5">
          <PriorityBadge priority={task.priority} />
          <span className="inline-flex min-w-[68px] items-center justify-end gap-1 tf-small-label text-muted-text tabular-nums">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {dueTime}
          </span>
        </div>

        <TaskActionsMenu
          task={task}
          onViewDetails={onViewTask}
          onEditTask={onEditTask}
          onToggleComplete={() => onToggleComplete?.(task)}
          onDeleteTask={onDeleteTask}
        />
      </div>
    </div>
  );
};
