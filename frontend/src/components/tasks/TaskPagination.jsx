import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  PAGE_SIZE_OPTIONS,
  buildPageTokens,
} from '../../utils/taskFilterUtils.js';
import { cn } from '../../utils/cn.js';

/**
 * Reusable pagination bar matching backend pagination metadata:
 * { currentPage, totalPages, totalTasks, limit, hasNextPage, hasPreviousPage }.
 */
export const TaskPagination = ({
  pagination,
  onPageChange,
  onLimitChange,
}) => {
  if (!pagination || pagination.totalTasks === 0) {
    return null;
  }

  const {
    currentPage,
    totalPages,
    totalTasks,
    limit,
    hasNextPage,
    hasPreviousPage,
  } = pagination;

  const startItem = (currentPage - 1) * limit + 1;
  const endItem = Math.min(currentPage * limit, totalTasks);
  const pageTokens = buildPageTokens(currentPage, totalPages);

  return (
    <nav
      aria-label="Task pagination"
      className="mt-6 flex flex-col gap-4 rounded-[14px] border border-border bg-card px-4 py-3 shadow-xs sm:flex-row sm:items-center sm:justify-between"
    >
      {/* Left: Results Summary + Page Size Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-start">
        <p className="tf-small-label text-secondary-text tabular-nums">
          Showing{' '}
          <span className="font-semibold text-primary-text">
            {startItem}–{endItem}
          </span>{' '}
          of{' '}
          <span className="font-semibold text-primary-text">{totalTasks}</span>{' '}
          {totalTasks === 1 ? 'task' : 'tasks'}
        </p>

        <div className="flex items-center gap-2">
          <label
            htmlFor="task-page-size"
            className="tf-small-label text-muted-text"
          >
            Per page
          </label>
          <select
            id="task-page-size"
            value={limit}
            onChange={(e) => onLimitChange?.(Number(e.target.value))}
            className="h-8 rounded-[8px] border border-border bg-input px-2 text-xs font-medium text-primary-text transition-colors hover:border-border-strong focus:border-brand cursor-pointer"
          >
            {PAGE_SIZE_OPTIONS.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Right: Page Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between gap-1.5 sm:justify-end">
          <button
            type="button"
            disabled={!hasPreviousPage}
            onClick={() => onPageChange?.(currentPage - 1)}
            aria-label="Previous page"
            className="inline-flex h-9 items-center gap-1 rounded-[9px] border border-border bg-card px-2.5 text-xs font-medium text-secondary-text transition-colors hover:bg-hover hover:text-primary-text disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Previous</span>
          </button>

          {/* Mobile Compact Indicator */}
          <span className="px-2 text-xs font-medium text-secondary-text sm:hidden tabular-nums">
            Page {currentPage} of {totalPages}
          </span>

          {/* Desktop / Tablet Page Numbers */}
          <div className="hidden sm:flex items-center gap-1">
            {pageTokens.map((token) => {
              if (typeof token === 'string') {
                return (
                  <span
                    key={token}
                    aria-hidden="true"
                    className="inline-flex h-9 w-7 items-center justify-center text-xs text-muted-text"
                  >
                    ...
                  </span>
                );
              }

              const isActive = token === currentPage;
              return (
                <button
                  key={token}
                  type="button"
                  aria-label={`Page ${token}`}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => onPageChange?.(token)}
                  className={cn(
                    'inline-flex h-9 min-w-[36px] items-center justify-center rounded-[9px] border px-2 text-xs font-medium transition-colors cursor-pointer tabular-nums',
                    isActive
                      ? 'border-transparent bg-brand text-brand-foreground shadow-xs'
                      : 'border-border bg-card text-secondary-text hover:bg-hover hover:text-primary-text'
                  )}
                >
                  {token}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={!hasNextPage}
            onClick={() => onPageChange?.(currentPage + 1)}
            aria-label="Next page"
            className="inline-flex h-9 items-center gap-1 rounded-[9px] border border-border bg-card px-2.5 text-xs font-medium text-secondary-text transition-colors hover:bg-hover hover:text-primary-text disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </nav>
  );
};
