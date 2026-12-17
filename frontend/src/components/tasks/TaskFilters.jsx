import {
  Calendar,
  CalendarClock,
  CalendarDays,
  CircleAlert,
  CircleCheck,
  Clock,
  Flag,
  Layers,
} from 'lucide-react';
import { cn } from '../../utils/cn.js';

const STATUS_META = {
  all: { label: 'All Statuses', Icon: Layers, dotClass: 'bg-border-strong' },
  pending: { label: 'Pending', Icon: Clock, dotClass: 'bg-warning' },
  completed: { label: 'Completed', Icon: CircleCheck, dotClass: 'bg-success' },
  upcoming: { label: 'Upcoming', Icon: CalendarClock, dotClass: 'bg-info' },
  overdue: { label: 'Overdue', Icon: CircleAlert, dotClass: 'bg-danger' },
};

const PRIORITY_META = [
  { value: '', label: 'All Priorities', dotClass: 'bg-border-strong' },
  { value: 'high', label: 'High', dotClass: 'bg-danger' },
  { value: 'medium', label: 'Medium', dotClass: 'bg-warning' },
  { value: 'low', label: 'Low', dotClass: 'bg-success' },
];

const DUE_META = [
  { value: '', label: 'Any Date', Icon: Calendar },
  { value: 'today', label: 'Today', Icon: CalendarDays },
  { value: 'tomorrow', label: 'Tomorrow', Icon: CalendarClock },
  { value: 'this-week', label: 'This Week', Icon: Calendar },
];

/**
 * Filter option sections (Status, Priority, Due Date) respecting page category constraints.
 */
export const TaskFilters = ({
  draft,
  onChange,
  filterConfig,
}) => {
  const statusOptions = filterConfig?.allowedStatuses || [];

  return (
    <div className="space-y-4">
      {/* Task Status */}
      {filterConfig?.showStatus && statusOptions.length > 0 && (
        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-text">
            Task Status
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {statusOptions.map((statusKey) => {
              const meta = STATUS_META[statusKey];
              if (!meta) return null;
              const isSelected = draft.status === statusKey;
              const Icon = meta.Icon;
              return (
                <button
                  key={statusKey}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onChange({ ...draft, status: statusKey })}
                  className={cn(
                    'flex items-center gap-2 rounded-[10px] border px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer',
                    isSelected
                      ? 'border-brand-subtle bg-brand-light text-brand'
                      : 'border-border bg-app/60 text-secondary-text hover:bg-hover hover:text-primary-text'
                  )}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{meta.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Priority */}
      {filterConfig?.showPriority && (
        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-text">
            Priority
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {PRIORITY_META.map((opt) => {
              const isSelected = draft.priority === opt.value;
              return (
                <button
                  key={opt.value || 'all-priorities'}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onChange({ ...draft, priority: opt.value })}
                  className={cn(
                    'flex items-center gap-2 rounded-[10px] border px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer',
                    isSelected
                      ? 'border-brand-subtle bg-brand-light text-brand'
                      : 'border-border bg-app/60 text-secondary-text hover:bg-hover hover:text-primary-text'
                  )}
                >
                  {opt.value ? (
                    <span
                      className={cn('h-2 w-2 rounded-full shrink-0', opt.dotClass)}
                      aria-hidden="true"
                    />
                  ) : (
                    <Flag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span className="truncate">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Due Date */}
      {filterConfig?.showDue && (
        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-text">
            Due Date
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {DUE_META.map((opt) => {
              const isSelected = draft.due === opt.value;
              const Icon = opt.Icon;
              return (
                <button
                  key={opt.value || 'any-date'}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onChange({ ...draft, due: opt.value })}
                  className={cn(
                    'flex items-center gap-2 rounded-[10px] border px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer',
                    isSelected
                      ? 'border-brand-subtle bg-brand-light text-brand'
                      : 'border-border bg-app/60 text-secondary-text hover:bg-hover hover:text-primary-text'
                  )}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
