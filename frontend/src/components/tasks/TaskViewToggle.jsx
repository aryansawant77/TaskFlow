import { LayoutGrid, List } from 'lucide-react';
import { VIEW_MODES } from '../../utils/taskUtils.js';
import { cn } from '../../utils/cn.js';

const OPTIONS = [
  { value: VIEW_MODES.LIST, label: 'List view', Icon: List },
  { value: VIEW_MODES.GRID, label: 'Grid view', Icon: LayoutGrid },
];

/**
 * Accessible segmented List/Grid view switcher.
 */
export const TaskViewToggle = ({ value = VIEW_MODES.LIST, onChange }) => {
  return (
    <div
      role="group"
      aria-label="Task layout view"
      className="inline-flex items-center rounded-[10px] border border-border bg-card p-1 shadow-xs"
    >
      {OPTIONS.map(({ value: mode, label, Icon }) => {
        const isActive = value === mode;
        return (
          <button
            key={mode}
            type="button"
            aria-label={label}
            aria-pressed={isActive}
            onClick={() => onChange?.(mode)}
            className={cn(
              'inline-flex h-8 items-center gap-1.5 rounded-[7px] px-2.5 text-xs font-medium transition-colors duration-150 cursor-pointer',
              isActive
                ? 'bg-brand-light text-brand'
                : 'text-muted-text hover:bg-hover hover:text-primary-text'
            )}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">
              {mode === VIEW_MODES.LIST ? 'List' : 'Grid'}
            </span>
          </button>
        );
      })}
    </div>
  );
};
