import { Flag } from 'lucide-react';
import { cn } from '../../utils/cn.js';

const PRIORITY_OPTIONS = [
  {
    value: 'low',
    label: 'Low',
    activeClass:
      'border-[var(--color-priority-low-border)] bg-[var(--color-priority-low-bg)] text-[var(--color-priority-low-text)]',
  },
  {
    value: 'medium',
    label: 'Medium',
    activeClass:
      'border-[var(--color-priority-medium-border)] bg-[var(--color-priority-medium-bg)] text-[var(--color-priority-medium-text)]',
  },
  {
    value: 'high',
    label: 'High',
    activeClass:
      'border-[var(--color-priority-high-border)] bg-[var(--color-priority-high-bg)] text-[var(--color-priority-high-text)]',
  },
];

/**
 * Accessible segmented priority selector (Low = Green, Medium = Amber, High = Red).
 */
export const PrioritySelector = ({ value = 'medium', onChange, error = '' }) => {
  return (
    <div className="w-full">
      <span className="mb-1.5 block tf-secondary-text font-medium text-primary-text">
        Priority
        <span className="ml-1 text-danger" aria-hidden="true">
          *
        </span>
      </span>

      <div
        role="radiogroup"
        aria-label="Task priority"
        className="grid grid-cols-3 gap-2.5"
      >
        {PRIORITY_OPTIONS.map((option) => {
          const isSelected = value === option.value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onChange?.(option.value)}
              className={cn(
                'inline-flex min-h-[42px] items-center justify-center gap-2 rounded-[10px] border px-3 py-2 text-sm font-medium transition-colors duration-150 cursor-pointer',
                isSelected
                  ? option.activeClass
                  : 'border-border bg-input text-secondary-text hover:bg-hover hover:text-primary-text'
              )}
            >
              <Flag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{option.label}</span>
            </button>
          );
        })}
      </div>

      {error && (
        <p role="alert" className="mt-1.5 tf-small-label text-danger">
          {error}
        </p>
      )}
    </div>
  );
};
