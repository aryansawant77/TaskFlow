import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { ROUTES } from '../../utils/constants.js';
import { cn } from '../../utils/cn.js';

/**
 * Global navbar task search bar with Ctrl/Cmd+K shortcut, Escape handling,
 * and URL synchronization with the /tasks workspace.
 */
export const GlobalSearch = ({ className = '', autoFocus = false, onSubmitted = null }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const isOnTasksRoute = location.pathname === ROUTES.TASKS;
  const urlSearch = isOnTasksRoute ? (searchParams.get('search') || '') : '';

  const [query, setQuery] = useState(urlSearch);
  const [prevSyncKey, setPrevSyncKey] = useState(`${location.pathname}::${urlSearch}`);
  const inputRef = useRef(null);

  const currentSyncKey = `${location.pathname}::${urlSearch}`;
  if (currentSyncKey !== prevSyncKey) {
    setPrevSyncKey(currentSyncKey);
    if (isOnTasksRoute) {
      setQuery(urlSearch);
    }
  }

  useEffect(() => {
    if (autoFocus && inputRef.current) {
      inputRef.current.focus();
    }
  }, [autoFocus]);

  useEffect(() => {
    const handleGlobalShortcut = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };

    window.addEventListener('keydown', handleGlobalShortcut);
    return () => window.removeEventListener('keydown', handleGlobalShortcut);
  }, []);

  const handleClear = () => {
    setQuery('');
    if (isOnTasksRoute && urlSearch) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('search');
      nextParams.delete('page');
      setSearchParams(nextParams);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmed = query.trim().slice(0, 100);

    if (trimmed) {
      navigate(`${ROUTES.TASKS}?search=${encodeURIComponent(trimmed)}`);
    } else {
      navigate(ROUTES.TASKS);
    }

    if (onSubmitted) {
      onSubmitted();
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      if (query) {
        handleClear();
      } else {
        inputRef.current?.blur();
      }
    }
  };

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className={cn('relative flex w-full max-w-md items-center', className)}
    >
      <label htmlFor="global-task-search" className="sr-only">
        Search tasks
      </label>

      <Search
        className="pointer-events-none absolute left-3.5 h-4 w-4 text-muted-text"
        aria-hidden="true"
      />

      <input
        ref={inputRef}
        id="global-task-search"
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Search tasks..."
        maxLength={100}
        className="w-full h-10 rounded-[10px] border border-border bg-input pl-10 pr-20 text-sm text-primary-text placeholder:text-muted-text transition-colors hover:border-border-strong focus:border-brand"
      />

      <div className="absolute right-2.5 flex items-center gap-1.5">
        {query ? (
          <button
            type="button"
            onClick={() => {
              handleClear();
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="inline-flex h-6 w-6 items-center justify-center rounded-[6px] text-muted-text transition-colors hover:bg-hover hover:text-primary-text cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : (
          <kbd
            aria-hidden="true"
            className="hidden sm:inline-flex items-center rounded-[6px] border border-border bg-app px-1.5 py-0.5 text-[11px] font-medium text-muted-text"
          >
            Ctrl + K
          </kbd>
        )}
      </div>
    </form>
  );
};
