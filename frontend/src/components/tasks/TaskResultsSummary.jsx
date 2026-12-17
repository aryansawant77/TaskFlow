/**
 * Displays accurate matching task counts with singular/plural grammar
 * before pagination slicing.
 */
export const TaskResultsSummary = ({
  totalMatching = 0,
  hasActiveFilters = false,
  pagination = null,
}) => {
  if (totalMatching === 0) {
    return (
      <p className="tf-small-label text-muted-text">
        {hasActiveFilters ? '0 matching tasks' : '0 tasks'}
      </p>
    );
  }

  const noun = totalMatching === 1 ? 'task' : 'tasks';

  if (pagination && pagination.totalPages > 1) {
    const start = (pagination.currentPage - 1) * pagination.limit + 1;
    const end = Math.min(
      pagination.currentPage * pagination.limit,
      pagination.totalTasks
    );

    return (
      <p className="tf-small-label text-secondary-text tabular-nums">
        Showing{' '}
        <span className="font-semibold text-primary-text">
          {start}–{end}
        </span>{' '}
        of{' '}
        <span className="font-semibold text-primary-text">
          {totalMatching}
        </span>{' '}
        {hasActiveFilters ? `matching ${noun}` : noun}
      </p>
    );
  }

  return (
    <p className="tf-small-label text-secondary-text tabular-nums">
      <span className="font-semibold text-primary-text">{totalMatching}</span>{' '}
      {hasActiveFilters ? `matching ${noun}` : noun}
    </p>
  );
};
