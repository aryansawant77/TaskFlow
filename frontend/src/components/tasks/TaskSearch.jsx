import { useRef } from 'react';
import { Search, X } from 'lucide-react';
import { cn } from '../../utils/cn.js';

/**
 * Controlled toolbar search input with clear button, 100-char cap, and accessible label.
 */
export const TaskSearch = ({
  value = '',
  onChange,
  onClear,
  placeholder = 'Search tasks...',
  className = '',
}) => {
  const inputRef = useRef(null);

  return (
    <div className={cn('relative flex w-full items-center', className)}>
      <label htmlFor="task-toolbar-search" className="sr-only">
        Search tasks by title or description
      </label>

      <Search
        className="pointer-events-none absolute left-3.5 h-4 w-4 text-muted-text"
        aria-hidden="true"
      />

      <input
        ref={inputRef}
        id="task-toolbar-search"
        type="text"
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && value) {
            e.stopPropagation();
            onClear?.();
          }
        }}
        placeholder={placeholder}
        maxLength={100}
        className="h-[42px] w-full rounded-[10px] border border-border bg-input pl-10 pr-9 text-sm text-primary-text placeholder:text-muted-text transition-colors hover:border-border-strong focus:border-brand"
      />

      {value && (
        <button
          type="button"
          onClick={() => {
            onClear?.();
            inputRef.current?.focus();
          }}
          aria-label="Clear search"
          className="absolute right-2.5 inline-flex h-6 w-6 items-center justify-center rounded-[6px] text-muted-text transition-colors hover:bg-hover hover:text-primary-text cursor-pointer"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
};
