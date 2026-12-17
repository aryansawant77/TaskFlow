import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { SlidersHorizontal, X } from 'lucide-react';
import { Button } from '../ui/Button.jsx';
import { IconButton } from '../ui/IconButton.jsx';
import { TaskFilters } from './TaskFilters.jsx';
import { cn } from '../../utils/cn.js';

/**
 * Filter trigger button opening a desktop popover or mobile bottom sheet.
 * Maintains temporary draft selections until Apply Filters is clicked;
 * clicking outside or pressing Escape discards unfinished edits.
 */
export const FilterDropdown = ({
  filters,
  filterConfig,
  activeFilterCount = 0,
  onApply,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState({
    status: filters.status,
    priority: filters.priority,
    due: filters.due,
  });
  const containerRef = useRef(null);

  const openDropdown = () => {
    setDraft({
      status: filters.status,
      priority: filters.priority,
      due: filters.due,
    });
    setIsOpen(true);
  };

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleOutsideClick = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    const originalOverflow = document.body.style.overflow;
    if (window.innerWidth < 640) {
      document.body.style.overflow = 'hidden';
    }

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.body.style.overflow = originalOverflow;
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  const handleResetDraft = () => {
    setDraft({ status: 'all', priority: '', due: '' });
  };

  const handleApply = () => {
    onApply?.(draft);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        onClick={() => (isOpen ? setIsOpen(false) : openDropdown())}
        className={cn(
          'inline-flex h-[42px] items-center gap-2 rounded-[10px] border px-3.5 text-sm font-medium transition-colors duration-150 cursor-pointer',
          activeFilterCount > 0 || isOpen
            ? 'border-brand-subtle bg-brand-light text-brand'
            : 'border-border bg-card text-secondary-text hover:bg-hover hover:text-primary-text shadow-xs'
        )}
      >
        <SlidersHorizontal className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>
          Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
        </span>
      </button>

      {/* Desktop / Tablet Anchored Popover */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Mobile Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 z-40 bg-slate-950/50 sm:hidden"
              aria-hidden="true"
            />

            <motion.div
              role="dialog"
              aria-label="Filter tasks"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className={cn(
                // Mobile bottom sheet
                'fixed inset-x-0 bottom-0 z-50 max-h-[82vh] overflow-y-auto rounded-t-[20px] border border-border bg-card p-5 shadow-[var(--shadow-md)]',
                // Desktop anchored popover
                'sm:absolute sm:inset-x-auto sm:bottom-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[340px] sm:max-w-[calc(100vw-2rem)] sm:rounded-[16px]'
              )}
            >
              <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
                <h2 className="text-sm font-semibold text-primary-text">
                  Filter Tasks
                </h2>
                <IconButton
                  label="Close filters"
                  size="sm"
                  onClick={() => setIsOpen(false)}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </IconButton>
              </div>

              <TaskFilters
                draft={draft}
                onChange={setDraft}
                filterConfig={filterConfig}
              />

              <div className="mt-5 flex items-center justify-between gap-2 border-t border-border pt-4">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleResetDraft}
                >
                  Reset Filters
                </Button>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button variant="primary" size="sm" onClick={handleApply}>
                    Apply Filters
                  </Button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};
