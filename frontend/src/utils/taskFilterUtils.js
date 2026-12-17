import { DEFAULT_TIMEZONE } from './constants.js';
import { getZonedDueBoundsMs } from './dateUtils.js';
import {
  filterTasksByCategory,
  isTaskOverdue,
  isTaskUpcoming,
} from './taskUtils.js';

export const ALLOWED_STATUSES = ['all', 'pending', 'completed', 'upcoming', 'overdue'];
export const ALLOWED_PRIORITIES = ['high', 'medium', 'low'];
export const ALLOWED_DUE_FILTERS = ['today', 'tomorrow', 'this-week'];
export const ALLOWED_SORTS = ['newest', 'oldest', 'nearest', 'farthest', 'priority'];
export const PAGE_SIZE_OPTIONS = [5, 10, 20, 50];
export const DEFAULT_PAGE_SIZE = 10;

export const DEFAULT_CATEGORY_SORTS = {
  all: 'newest',
  today: 'nearest',
  upcoming: 'nearest',
  pending: 'nearest',
  completed: 'newest',
  overdue: 'nearest',
};

const PRIORITY_RANK = {
  high: 3,
  medium: 2,
  low: 1,
};

/**
 * Returns supported filter controls for each category page to prevent contradictory options.
 */
export const getCategoryFilterConfig = (category = 'all') => {
  if (category === 'today') {
    return {
      showStatus: true,
      allowedStatuses: ['all', 'pending', 'completed', 'overdue'],
      showPriority: true,
      showDue: false,
    };
  }

  if (category === 'pending') {
    return {
      showStatus: true,
      allowedStatuses: ['all', 'upcoming', 'overdue'],
      showPriority: true,
      showDue: true,
    };
  }

  if (category === 'upcoming' || category === 'completed') {
    return {
      showStatus: false,
      allowedStatuses: [],
      showPriority: true,
      showDue: true,
    };
  }

  if (category === 'overdue') {
    return {
      showStatus: false,
      allowedStatuses: [],
      showPriority: true,
      showDue: false,
    };
  }

  return {
    showStatus: true,
    allowedStatuses: ALLOWED_STATUSES,
    showPriority: true,
    showDue: true,
  };
};

/**
 * Parses and safely normalizes URLSearchParams into a clean filter state.
 */
export const parseFiltersFromSearchParams = (searchParams, category = 'all') => {
  const config = getCategoryFilterConfig(category);
  const defaultSort = DEFAULT_CATEGORY_SORTS[category] || 'newest';

  const rawSearch = searchParams.get('search') || '';
  const search = rawSearch.trim().slice(0, 100);

  const rawStatus = (searchParams.get('status') || 'all').toLowerCase();
  const status =
    config.showStatus && config.allowedStatuses.includes(rawStatus)
      ? rawStatus
      : 'all';

  const rawPriority = (searchParams.get('priority') || '').toLowerCase();
  const priority = ALLOWED_PRIORITIES.includes(rawPriority) ? rawPriority : '';

  const rawDue = (searchParams.get('due') || '').toLowerCase();
  const due =
    config.showDue && ALLOWED_DUE_FILTERS.includes(rawDue) ? rawDue : '';

  const rawSort = (searchParams.get('sort') || defaultSort).toLowerCase();
  const sort = ALLOWED_SORTS.includes(rawSort) ? rawSort : defaultSort;

  const parsedPage = Number.parseInt(searchParams.get('page') || '1', 10);
  const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;

  const parsedLimit = Number.parseInt(
    searchParams.get('limit') || String(DEFAULT_PAGE_SIZE),
    10
  );
  const limit = PAGE_SIZE_OPTIONS.includes(parsedLimit)
    ? parsedLimit
    : DEFAULT_PAGE_SIZE;

  return {
    search,
    status,
    priority,
    due,
    sort,
    page,
    limit,
  };
};

/**
 * Builds clean URLSearchParams omitting default/empty values.
 */
export const serializeFiltersToSearchParams = (filters, category = 'all') => {
  const params = new URLSearchParams();
  const defaultSort = DEFAULT_CATEGORY_SORTS[category] || 'newest';

  if (filters.search) {
    params.set('search', filters.search);
  }
  if (filters.status && filters.status !== 'all') {
    params.set('status', filters.status);
  }
  if (filters.priority) {
    params.set('priority', filters.priority);
  }
  if (filters.due) {
    params.set('due', filters.due);
  }
  if (filters.sort && filters.sort !== defaultSort) {
    params.set('sort', filters.sort);
  }
  if (filters.page && filters.page > 1) {
    params.set('page', String(filters.page));
  }
  if (filters.limit && filters.limit !== DEFAULT_PAGE_SIZE) {
    params.set('limit', String(filters.limit));
  }

  return params;
};

/**
 * Converts frontend filter state into backend-compatible GET /api/tasks query parameters
 * for future TanStack Query integration (never sends priority=all or empty strings).
 */
export const buildBackendTaskQueryParams = (filters = {}) => {
  const query = {};

  if (filters.search?.trim()) {
    query.search = filters.search.trim().slice(0, 100);
  }
  if (filters.status && filters.status !== 'all') {
    query.status = filters.status;
  }
  if (filters.priority && ALLOWED_PRIORITIES.includes(filters.priority)) {
    query.priority = filters.priority;
  }
  if (filters.due && ALLOWED_DUE_FILTERS.includes(filters.due)) {
    query.due = filters.due;
  }
  if (filters.sort && ALLOWED_SORTS.includes(filters.sort)) {
    query.sort = filters.sort;
  }
  query.page = filters.page >= 1 ? filters.page : 1;
  query.limit = filters.limit >= 1 && filters.limit <= 100 ? filters.limit : DEFAULT_PAGE_SIZE;

  return query;
};

/**
 * Builds backend-compatible GET /api/tasks query parameters for a given
 * task category route ('all', 'today', 'upcoming', 'pending', 'completed', 'overdue').
 */
export const buildCategoryBackendQueryParams = (category = 'all', filters = {}) => {
  const base = buildBackendTaskQueryParams(filters);

  if (category === 'today') {
    return {
      ...base,
      due: 'today',
    };
  }

  if (category === 'pending') {
    return {
      ...base,
      status:
        base.status === 'upcoming' || base.status === 'overdue'
          ? base.status
          : 'pending',
    };
  }

  if (category === 'completed') {
    const next = { ...base, status: 'completed' };
    return next;
  }

  if (category === 'upcoming') {
    return {
      ...base,
      status: 'upcoming',
    };
  }

  if (category === 'overdue') {
    const next = { ...base, status: 'overdue' };
    delete next.due;
    return next;
  }

  return base;
};

const compareIdsDesc = (a, b) => String(b._id || '').localeCompare(String(a._id || ''));
const compareIdsAsc = (a, b) => String(a._id || '').localeCompare(String(b._id || ''));

/**
 * Sorts a cloned task array without mutating the source dataset,
 * using consistent _id tie-breakers matching the backend.
 */
export const sortTasks = (tasks = [], sort = 'newest') => {
  const list = [...tasks];

  if (sort === 'oldest') {
    return list.sort((a, b) => {
      const diff =
        new Date(a.createdAt || a.dueDate).getTime() -
        new Date(b.createdAt || b.dueDate).getTime();
      return diff !== 0 ? diff : compareIdsAsc(a, b);
    });
  }

  if (sort === 'nearest') {
    return list.sort((a, b) => {
      const diff = new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      return diff !== 0 ? diff : compareIdsAsc(a, b);
    });
  }

  if (sort === 'farthest') {
    return list.sort((a, b) => {
      const diff = new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime();
      return diff !== 0 ? diff : compareIdsDesc(a, b);
    });
  }

  if (sort === 'priority') {
    return list.sort((a, b) => {
      const rankDiff =
        (PRIORITY_RANK[b.priority] || 0) - (PRIORITY_RANK[a.priority] || 0);
      return rankDiff !== 0 ? rankDiff : compareIdsDesc(a, b);
    });
  }

  // 'newest' default
  return list.sort((a, b) => {
    const diff =
      new Date(b.createdAt || b.dueDate).getTime() -
      new Date(a.createdAt || a.dueDate).getTime();
    return diff !== 0 ? diff : compareIdsDesc(a, b);
  });
};

/**
 * Executes the full client-side task discovery pipeline in exact backend order:
 * 1. Route category -> 2. Search -> 3. Status -> 4. Priority -> 5. Due date ->
 * 6. Sort -> 7. Matching total count -> 8. Pagination with safe page clamping.
 */
export const applyTaskFiltersAndPagination = (
  tasks = [],
  category = 'all',
  filters = {},
  now = new Date()
) => {
  // 1. Category scope
  let result = filterTasksByCategory(tasks, category, now);

  // 2. Literal case-insensitive partial search across title and description
  const trimmedSearch = (filters.search || '').trim().slice(0, 100).toLowerCase();
  if (trimmedSearch) {
    result = result.filter((task) => {
      const titleMatch = String(task.title || '').toLowerCase().includes(trimmedSearch);
      const descMatch = String(task.description || '')
        .toLowerCase()
        .includes(trimmedSearch);
      return titleMatch || descMatch;
    });
  }

  // 3. Status filter
  if (filters.status && filters.status !== 'all') {
    if (filters.status === 'pending') {
      result = result.filter((t) => !t.isCompleted);
    } else if (filters.status === 'completed') {
      result = result.filter((t) => t.isCompleted);
    } else if (filters.status === 'overdue') {
      result = result.filter((t) => isTaskOverdue(t, now));
    } else if (filters.status === 'upcoming') {
      result = result.filter((t) => isTaskUpcoming(t, now));
    }
  }

  // 4. Priority filter
  if (filters.priority && ALLOWED_PRIORITIES.includes(filters.priority)) {
    result = result.filter((t) => t.priority === filters.priority);
  }

  // 5. Due date filter (Asia/Kolkata, inclusive start, exclusive end)
  if (filters.due && ALLOWED_DUE_FILTERS.includes(filters.due)) {
    const bounds = getZonedDueBoundsMs(filters.due, now, DEFAULT_TIMEZONE);
    if (bounds) {
      result = result.filter((t) => {
        const dueMs = new Date(t.dueDate).getTime();
        return dueMs >= bounds.startMs && dueMs < bounds.endMs;
      });
    }
  }

  // 6. Sorting before pagination
  const defaultSort = DEFAULT_CATEGORY_SORTS[category] || 'newest';
  const sorted = sortTasks(result, filters.sort || defaultSort);

  // 7. Total matching tasks before pagination
  const totalTasks = sorted.length;
  const limit =
    Number.isInteger(filters.limit) && filters.limit >= 1 && filters.limit <= 100
      ? filters.limit
      : DEFAULT_PAGE_SIZE;

  // 8. Pagination & page clamping
  const totalPages = totalTasks === 0 ? 0 : Math.ceil(totalTasks / limit);
  const requestedPage = filters.page >= 1 ? filters.page : 1;
  const currentPage =
    totalPages === 0 ? 1 : Math.min(requestedPage, totalPages);
  const startIndex = (currentPage - 1) * limit;
  const items = sorted.slice(startIndex, startIndex + limit);

  return {
    items,
    categoryTotalCount: filterTasksByCategory(tasks, category, now).length,
    pagination: {
      currentPage,
      totalPages,
      totalTasks,
      limit,
      hasNextPage: currentPage < totalPages,
      hasPreviousPage: currentPage > 1 && totalPages > 0,
    },
  };
};

/**
 * Generates page numbers and ellipsis tokens for pagination controls.
 */
export const buildPageTokens = (currentPage, totalPages) => {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const tokens = [1];
  const left = Math.max(2, currentPage - 1);
  const right = Math.min(totalPages - 1, currentPage + 1);

  if (left > 2) {
    tokens.push('ellipsis-left');
  }

  for (let p = left; p <= right; p += 1) {
    tokens.push(p);
  }

  if (right < totalPages - 1) {
    tokens.push('ellipsis-right');
  }

  tokens.push(totalPages);
  return tokens;
};
