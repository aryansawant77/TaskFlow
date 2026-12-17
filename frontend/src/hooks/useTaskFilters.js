import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  DEFAULT_CATEGORY_SORTS,
  buildBackendTaskQueryParams,
  getCategoryFilterConfig,
  parseFiltersFromSearchParams,
  serializeFiltersToSearchParams,
} from '../utils/taskFilterUtils.js';

/**
 * Synchronizes task search (300ms debounced), status/priority/due filters,
 * sorting, and pagination with React Router URLSearchParams cleanly and race-free.
 */
export const useTaskFilters = (category = 'all') => {
  const [searchParams, setSearchParams] = useSearchParams();
  const filterConfig = useMemo(
    () => getCategoryFilterConfig(category),
    [category]
  );

  const filters = useMemo(
    () => parseFiltersFromSearchParams(searchParams, category),
    [searchParams, category]
  );

  const [searchInput, setSearchInput] = useState(filters.search);
  const [prevUrlSearch, setPrevUrlSearch] = useState(filters.search);
  const debounceTimerRef = useRef(null);

  const clearPendingSearchTimer = useCallback(() => {
    if (debounceTimerRef.current) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => clearPendingSearchTimer(), [clearPendingSearchTimer]);

  // Keep controlled input aligned when URL search changes externally (GlobalSearch, Back/Forward)
  if (filters.search !== prevUrlSearch) {
    setPrevUrlSearch(filters.search);
    setSearchInput(filters.search);
  }

  const updateUrlFilters = useCallback(
    (patch, { resetPage = true } = {}) => {
      const nextFilters = {
        ...filters,
        ...patch,
        ...(resetPage ? { page: 1 } : {}),
      };
      const nextParams = serializeFiltersToSearchParams(nextFilters, category);
      setSearchParams(nextParams, { replace: false });
    },
    [filters, category, setSearchParams]
  );

  const handleSearchChange = useCallback(
    (nextValue) => {
      const capped = String(nextValue || '').slice(0, 100);
      setSearchInput(capped);
      clearPendingSearchTimer();

      debounceTimerRef.current = window.setTimeout(() => {
        const normalized = capped.trim();
        if (normalized !== filters.search) {
          updateUrlFilters({ search: normalized }, { resetPage: true });
        }
      }, 300);
    },
    [clearPendingSearchTimer, filters.search, updateUrlFilters]
  );

  const clearSearch = useCallback(() => {
    clearPendingSearchTimer();
    setSearchInput('');
    if (filters.search) {
      updateUrlFilters({ search: '' }, { resetPage: true });
    }
  }, [clearPendingSearchTimer, filters.search, updateUrlFilters]);

  const applyFilterValues = useCallback(
    (nextValues) => {
      updateUrlFilters(
        {
          status: nextValues.status ?? 'all',
          priority: nextValues.priority ?? '',
          due: nextValues.due ?? '',
        },
        { resetPage: true }
      );
    },
    [updateUrlFilters]
  );

  const setSort = useCallback(
    (sort) => {
      updateUrlFilters({ sort }, { resetPage: true });
    },
    [updateUrlFilters]
  );

  const setPage = useCallback(
    (page) => {
      updateUrlFilters({ page }, { resetPage: false });
    },
    [updateUrlFilters]
  );

  const setLimit = useCallback(
    (limit) => {
      updateUrlFilters({ limit }, { resetPage: true });
    },
    [updateUrlFilters]
  );

  const removeFilter = useCallback(
    (key) => {
      if (key === 'search') {
        clearPendingSearchTimer();
        setSearchInput('');
        updateUrlFilters({ search: '' }, { resetPage: true });
        return;
      }
      if (key === 'status') {
        updateUrlFilters({ status: 'all' }, { resetPage: true });
        return;
      }
      if (key === 'priority') {
        updateUrlFilters({ priority: '' }, { resetPage: true });
        return;
      }
      if (key === 'due') {
        updateUrlFilters({ due: '' }, { resetPage: true });
      }
    },
    [clearPendingSearchTimer, updateUrlFilters]
  );

  const clearAllFilters = useCallback(() => {
    clearPendingSearchTimer();
    setSearchInput('');
    updateUrlFilters(
      {
        search: '',
        status: 'all',
        priority: '',
        due: '',
        sort: DEFAULT_CATEGORY_SORTS[category] || 'newest',
      },
      { resetPage: true }
    );
  }, [category, clearPendingSearchTimer, updateUrlFilters]);

  const activeFilterCount =
    (filters.status !== 'all' ? 1 : 0) +
    (filters.priority ? 1 : 0) +
    (filters.due ? 1 : 0);

  const hasActiveSearchOrFilters =
    Boolean(filters.search) || activeFilterCount > 0;

  const backendQueryParams = useMemo(
    () => buildBackendTaskQueryParams(filters),
    [filters]
  );

  return {
    filters,
    filterConfig,
    searchInput,
    setSearchInput: handleSearchChange,
    clearSearch,
    applyFilterValues,
    setSort,
    setPage,
    setLimit,
    removeFilter,
    clearAllFilters,
    activeFilterCount,
    hasActiveSearchOrFilters,
    backendQueryParams,
  };
};
