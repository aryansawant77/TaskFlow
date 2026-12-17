import { TaskSearch } from './TaskSearch.jsx';
import { FilterDropdown } from './FilterDropdown.jsx';
import { TaskSortDropdown } from './TaskSortDropdown.jsx';
import { TaskViewToggle } from './TaskViewToggle.jsx';
import { ActiveFilterChips } from './ActiveFilterChips.jsx';
import { TaskResultsSummary } from './TaskResultsSummary.jsx';

/**
 * Unified task discovery toolbar containing search, filters, sorting,
 * view toggle, removable active filter chips, and matching results summary.
 */
export const TaskToolbar = ({
  searchInput,
  onSearchChange,
  onClearSearch,
  filters,
  filterConfig,
  activeFilterCount,
  hasActiveSearchOrFilters,
  onApplyFilters,
  onSortChange,
  onRemoveFilter,
  onClearAll,
  viewMode,
  onViewModeChange,
  pagination,
}) => {
  return (
    <section aria-label="Task search, filters, and sorting" className="mb-5 space-y-3">
      {/* Main Toolbar Row */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="w-full lg:max-w-sm">
          <TaskSearch
            value={searchInput}
            onChange={onSearchChange}
            onClear={onClearSearch}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:justify-end">
          <div className="flex flex-wrap items-center gap-2.5">
            <FilterDropdown
              filters={filters}
              filterConfig={filterConfig}
              activeFilterCount={activeFilterCount}
              onApply={onApplyFilters}
            />

            <TaskSortDropdown value={filters.sort} onChange={onSortChange} />
          </div>

          <TaskViewToggle value={viewMode} onChange={onViewModeChange} />
        </div>
      </div>

      {/* Active Filter Chips & Results Summary */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <ActiveFilterChips
          filters={filters}
          onRemove={onRemoveFilter}
          onClearAll={onClearAll}
        />

        <div className="sm:ml-auto">
          <TaskResultsSummary
            totalMatching={pagination?.totalTasks ?? 0}
            hasActiveFilters={hasActiveSearchOrFilters}
            pagination={pagination}
          />
        </div>
      </div>
    </section>
  );
};
