import { X } from 'lucide-react';

const STATUS_LABELS = {
  pending: 'Pending',
  completed: 'Completed',
  upcoming: 'Upcoming',
  overdue: 'Overdue',
};

const PRIORITY_LABELS = {
  high: 'High Priority',
  medium: 'Medium Priority',
  low: 'Low Priority',
};

const DUE_LABELS = {
  today: 'Today',
  tomorrow: 'Tomorrow',
  'this-week': 'This Week',
};

/**
 * Displays removable active filter and search chips below the toolbar.
 * Hidden automatically when no optional filters or search are active.
 */
export const ActiveFilterChips = ({ filters, onRemove, onClearAll }) => {
  const chips = [];

  if (filters.status && filters.status !== 'all') {
    chips.push({
      key: 'status',
      label: STATUS_LABELS[filters.status] || filters.status,
    });
  }
  if (filters.priority) {
    chips.push({
      key: 'priority',
      label: PRIORITY_LABELS[filters.priority] || filters.priority,
    });
  }
  if (filters.due) {
    chips.push({
      key: 'due',
      label: DUE_LABELS[filters.due] || filters.due,
    });
  }
  if (filters.search) {
    chips.push({
      key: 'search',
      label: `Search: ${filters.search}`,
    });
  }

  if (chips.length === 0) {
    return null;
  }

  return (
    <div
      aria-label="Active filters"
      className="flex flex-wrap items-center gap-2"
    >
      {chips.map((chip) => (
        <span
          key={chip.key}
          className="inline-flex items-center gap-1.5 rounded-full border border-brand-subtle bg-brand-light px-3 py-1 text-xs font-medium text-brand"
        >
          <span className="max-w-[200px] truncate">{chip.label}</span>
          <button
            type="button"
            onClick={() => onRemove?.(chip.key)}
            aria-label={`Remove ${chip.label} filter`}
            className="inline-flex h-4 w-4 items-center justify-center rounded-full transition-colors hover:bg-brand-subtle cursor-pointer"
          >
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
        </span>
      ))}

      <button
        type="button"
        onClick={onClearAll}
        className="ml-1 text-xs font-semibold text-secondary-text transition-colors hover:text-brand cursor-pointer"
      >
        Clear All
      </button>
    </div>
  );
};
