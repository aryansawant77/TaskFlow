import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { PageHeader } from '../common/PageHeader.jsx';
import { Badge } from '../ui/Badge.jsx';
import { Card } from '../ui/Card.jsx';
import { Button } from '../ui/Button.jsx';
import { TaskList } from './TaskList.jsx';
import { TaskGrid } from './TaskGrid.jsx';
import { TaskToolbar } from './TaskToolbar.jsx';
import { TaskPagination } from './TaskPagination.jsx';
import { TaskEmptyState } from './TaskEmptyState.jsx';
import { NoSearchResults } from './NoSearchResults.jsx';
import { TaskSkeleton } from './TaskSkeleton.jsx';
import { useTaskUi } from '../../hooks/useTaskUi.js';
import { useTaskFilters } from '../../hooks/useTaskFilters.js';
import { useTasks } from '../../hooks/useTasks.js';
import { useTaskStats } from '../../hooks/useTaskStats.js';
import { useToggleTaskCompletion } from '../../hooks/useTaskMutations.js';
import { TASK_VIEW_STORAGE_KEY, VIEW_MODES } from '../../utils/taskUtils.js';
import { buildCategoryBackendQueryParams } from '../../utils/taskFilterUtils.js';

const getInitialViewMode = () => {
  if (typeof window === 'undefined') return VIEW_MODES.LIST;
  try {
    const saved = window.localStorage.getItem(TASK_VIEW_STORAGE_KEY);
    if (saved === VIEW_MODES.GRID || saved === VIEW_MODES.LIST) {
      return saved;
    }
  } catch {
    // Ignore storage read errors
  }
  return VIEW_MODES.LIST;
};

/**
 * Shared task workspace layout powering All Tasks, Today, Upcoming, Pending,
 * Completed, and Overdue routes with live MongoDB/Express API queries,
 * URL-synced search/filters/sorting/pagination, and owner-scoped mutations.
 */
export const TaskPageView = ({
  category = 'all',
  title,
  subtitle,
  showCompletedTimestamp = false,
}) => {
  const {
    openCreateModal,
    openDetailsModal,
    openEditModal,
    openDeleteDialog,
  } = useTaskUi();

  const {
    filters,
    filterConfig,
    searchInput,
    setSearchInput,
    clearSearch,
    applyFilterValues,
    setSort,
    setPage,
    setLimit,
    removeFilter,
    clearAllFilters,
    activeFilterCount,
    hasActiveSearchOrFilters,
  } = useTaskFilters(category);

  const [viewMode, setViewMode] = useState(getInitialViewMode);
  const [now] = useState(() => new Date());

  useEffect(() => {
    try {
      window.localStorage.setItem(TASK_VIEW_STORAGE_KEY, viewMode);
    } catch {
      // Ignore storage write errors
    }
  }, [viewMode]);

  const queryParams = useMemo(
    () => buildCategoryBackendQueryParams(category, filters),
    [category, filters]
  );

  const { data, isLoading, isError, error, refetch } = useTasks(queryParams);
  const { data: statsData } = useTaskStats({ enabled: category === 'today' });
  const { toggleTask, pendingTaskIds } = useToggleTaskCompletion();

  const visibleTasks = data?.tasks || [];
  const pagination = data?.pagination || {
    currentPage: filters.page || 1,
    totalPages: 0,
    totalTasks: 0,
    limit: filters.limit || 10,
    hasNextPage: false,
    hasPreviousPage: false,
  };
  const totalMatching = pagination.totalTasks ?? 0;

  // Adjust current page automatically if deleting items empties page > 1
  useEffect(() => {
    if (
      !isLoading &&
      !isError &&
      visibleTasks.length === 0 &&
      pagination.currentPage > 1 &&
      pagination.totalPages < pagination.currentPage
    ) {
      setPage(Math.max(1, pagination.totalPages));
    }
  }, [
    isLoading,
    isError,
    visibleTasks.length,
    pagination.currentPage,
    pagination.totalPages,
    setPage,
  ]);

  const countBadgeText =
    category === 'today' && !hasActiveSearchOrFilters && statsData?.stats
      ? `${statsData.stats.todayTasks ?? 0} pending / ${totalMatching} total`
      : `${totalMatching} ${totalMatching === 1 ? 'task' : 'tasks'}`;

  return (
    <div>
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={
          !isLoading && !isError ? (
            <Badge
              variant={
                category === 'overdue' && totalMatching > 0
                  ? 'overdue'
                  : 'neutral'
              }
              className="px-3 py-1 tabular-nums"
            >
              {countBadgeText}
            </Badge>
          ) : null
        }
      />

      <TaskToolbar
        searchInput={searchInput}
        onSearchChange={setSearchInput}
        onClearSearch={clearSearch}
        filters={filters}
        filterConfig={filterConfig}
        activeFilterCount={activeFilterCount}
        hasActiveSearchOrFilters={hasActiveSearchOrFilters}
        onApplyFilters={applyFilterValues}
        onSortChange={setSort}
        onRemoveFilter={removeFilter}
        onClearAll={clearAllFilters}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        pagination={pagination}
      />

      {isLoading ? (
        <TaskSkeleton viewMode={viewMode} />
      ) : isError ? (
        <Card role="alert" className="mx-auto max-w-lg p-6 text-center sm:p-8">
          <div className="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-[12px] bg-danger-bg text-danger">
            <AlertCircle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="tf-section-heading text-primary-text">
            Unable to load tasks
          </h2>
          <p className="mt-2 tf-secondary-text text-secondary-text">
            {error?.message || 'We could not retrieve your tasks right now. Please try again.'}
          </p>
          <div className="mt-5 flex justify-center">
            <Button
              variant="primary"
              leftIcon={<RefreshCw className="h-4 w-4" />}
              onClick={() => refetch()}
            >
              Retry
            </Button>
          </div>
        </Card>
      ) : totalMatching === 0 && !hasActiveSearchOrFilters ? (
        <TaskEmptyState category={category} onAddTask={openCreateModal} />
      ) : visibleTasks.length === 0 ? (
        <NoSearchResults onClearFilters={clearAllFilters} />
      ) : viewMode === VIEW_MODES.GRID ? (
        <TaskGrid
          tasks={visibleTasks}
          now={now}
          showCompletedTimestamp={showCompletedTimestamp}
          pendingTaskIds={pendingTaskIds}
          onToggleComplete={toggleTask}
          onViewDetails={openDetailsModal}
          onEditTask={openEditModal}
          onDeleteTask={openDeleteDialog}
        />
      ) : (
        <TaskList
          tasks={visibleTasks}
          now={now}
          showCompletedTimestamp={showCompletedTimestamp}
          pendingTaskIds={pendingTaskIds}
          onToggleComplete={toggleTask}
          onViewDetails={openDetailsModal}
          onEditTask={openEditModal}
          onDeleteTask={openDeleteDialog}
        />
      )}

      {!isLoading && !isError && (
        <TaskPagination
          pagination={pagination}
          onPageChange={setPage}
          onLimitChange={setLimit}
        />
      )}
    </div>
  );
};
