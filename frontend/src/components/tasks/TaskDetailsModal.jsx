import {
  AlertCircle,
  Calendar,
  Check,
  Clock,
  Pencil,
  RefreshCw,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { Modal } from '../ui/Modal.jsx';
import { Button } from '../ui/Button.jsx';
import { Skeleton } from '../ui/Skeleton.jsx';
import { PriorityBadge } from './PriorityBadge.jsx';
import { StatusBadge } from './StatusBadge.jsx';
import { useTaskDetails } from '../../hooks/useTaskDetails.js';
import {
  formatTaskDate,
  formatTaskDateTime,
  formatTaskTime,
} from '../../utils/dateUtils.js';
import { getTaskStatus, isTaskOverdue } from '../../utils/taskUtils.js';
import { cn } from '../../utils/cn.js';

/**
 * Read-only task details modal fetching the latest owner-scoped task via GET /api/tasks/:id.
 * Handles loading skeletons, 404 non-disclosure errors, stale switch prevention, and live actions.
 */
export const TaskDetailsModal = ({
  taskId,
  now = new Date(),
  pendingTaskIds = [],
  onClose,
  onEditTask,
  onToggleComplete,
  onDeleteTask,
}) => {
  const isOpen = Boolean(taskId);
  const { data, isLoading, isError, error, refetch } = useTaskDetails(taskId, {
    enabled: isOpen,
  });

  const task = data?.task || null;
  const status = task ? getTaskStatus(task, now) : 'pending';
  const overdue = task ? isTaskOverdue(task, now) : false;
  const isToggling = Boolean(task && pendingTaskIds.includes(task._id));

  const modalTitle = isLoading
    ? 'Loading task details...'
    : isError
      ? 'Task Unavailable'
      : task?.title || 'Task Details';

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={modalTitle} size="md">
      <div className="max-h-[calc(100vh-11rem)] space-y-5 overflow-y-auto pr-1">
        {isLoading ? (
          <div aria-label="Loading task details" aria-busy="true" className="space-y-4">
            <div className="flex items-center gap-2">
              <Skeleton rounded="rounded-full" className="h-6 w-20" />
              <Skeleton rounded="rounded-full" className="h-6 w-24" />
            </div>
            <Skeleton className="h-24 w-full" />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          </div>
        ) : isError ? (
          <div
            role="alert"
            className="rounded-[12px] border border-danger/30 bg-danger-bg p-5 text-center"
          >
            <div className="mx-auto mb-3 inline-flex h-10 w-10 items-center justify-center rounded-[10px] bg-card text-danger">
              <AlertCircle className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="text-sm font-semibold text-primary-text">
              {error?.status === 404
                ? 'Task not found or no longer available.'
                : error?.message || 'Unable to load task details.'}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2.5">
              {error?.status !== 404 && (
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                  onClick={() => refetch()}
                >
                  Retry
                </Button>
              )}
              <Button variant="primary" size="sm" onClick={onClose}>
                Close
              </Button>
            </div>
          </div>
        ) : (
          task && (
            <>
              {/* Status & Priority Badges */}
              <div className="flex flex-wrap items-center gap-2">
                <PriorityBadge priority={task.priority} />
                <StatusBadge status={status} />
              </div>

              {/* Full Wrapped Description */}
              <div className="rounded-[12px] border border-border bg-app/70 p-4">
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-text">
                  Description
                </p>
                {task.description ? (
                  <p className="whitespace-pre-wrap break-words tf-body-text text-primary-text">
                    {task.description}
                  </p>
                ) : (
                  <p className="tf-secondary-text italic text-muted-text">
                    No description provided for this task.
                  </p>
                )}
              </div>

              {/* Dates Grid */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-[12px] border border-border bg-app/60 px-3.5 py-2.5">
                  <span className="inline-flex items-center gap-1.5 tf-small-label text-muted-text">
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    Due Date
                  </span>
                  <p
                    className={cn(
                      'mt-1 text-sm font-medium',
                      overdue ? 'text-danger' : 'text-primary-text'
                    )}
                  >
                    {formatTaskDate(task.dueDate)}
                  </p>
                </div>

                <div className="rounded-[12px] border border-border bg-app/60 px-3.5 py-2.5">
                  <span className="inline-flex items-center gap-1.5 tf-small-label text-muted-text">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    Due Time (IST)
                  </span>
                  <p
                    className={cn(
                      'mt-1 text-sm font-medium',
                      overdue ? 'text-danger' : 'text-primary-text'
                    )}
                  >
                    {formatTaskTime(task.dueDate)}
                  </p>
                </div>

                <div className="rounded-[12px] border border-border bg-app/60 px-3.5 py-2.5">
                  <span className="tf-small-label text-muted-text">Created</span>
                  <p className="mt-1 text-xs font-medium text-secondary-text">
                    {formatTaskDateTime(task.createdAt)}
                  </p>
                </div>

                <div className="rounded-[12px] border border-border bg-app/60 px-3.5 py-2.5">
                  <span className="tf-small-label text-muted-text">Last Updated</span>
                  <p className="mt-1 text-xs font-medium text-secondary-text">
                    {formatTaskDateTime(task.updatedAt)}
                  </p>
                </div>

                {task.isCompleted && task.completedAt && (
                  <div className="sm:col-span-2 rounded-[12px] border border-[var(--color-success-border)] bg-[var(--color-success-bg)] px-3.5 py-2.5">
                    <span className="tf-small-label text-[var(--color-success)]">
                      Completed On
                    </span>
                    <p className="mt-0.5 text-xs font-medium text-primary-text">
                      {formatTaskDateTime(task.completedAt)} IST
                    </p>
                  </div>
                )}
              </div>

              {/* Modal Action Footer */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={isToggling}
                    leftIcon={<Pencil className="h-3.5 w-3.5" />}
                    onClick={() => {
                      onClose?.();
                      onEditTask?.(task);
                    }}
                  >
                    Edit Task
                  </Button>

                  <Button
                    variant={task.isCompleted ? 'secondary' : 'primary'}
                    size="sm"
                    isLoading={isToggling}
                    disabled={isToggling}
                    leftIcon={
                      task.isCompleted ? (
                        <RotateCcw className="h-3.5 w-3.5" />
                      ) : (
                        <Check className="h-3.5 w-3.5" />
                      )
                    }
                    onClick={() => onToggleComplete?.(task)}
                  >
                    {task.isCompleted ? 'Reopen Task' : 'Complete Task'}
                  </Button>

                  <Button
                    variant="danger"
                    size="sm"
                    disabled={isToggling}
                    leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                    onClick={() => onDeleteTask?.(task)}
                  >
                    Delete Task
                  </Button>
                </div>

                <Button variant="ghost" size="sm" onClick={onClose}>
                  Close
                </Button>
              </div>
            </>
          )
        )}
      </div>
    </Modal>
  );
};
