import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpDown, Check } from 'lucide-react';
import { cn } from '../../utils/cn.js';

const SORT_ITEMS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'nearest', label: 'Nearest Deadline' },
  { value: 'farthest', label: 'Farthest Deadline' },
  { value: 'priority', label: 'Priority: High to Low' },
];

/**
 * Reusable Sort By dropdown mapped directly to backend sort parameter values.
 */
export const TaskSortDropdown = ({ value = 'newest', onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  const activeOption =
    SORT_ITEMS.find((item) => item.value === value) || SORT_ITEMS[0];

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

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label={`Sort tasks by ${activeOption.label}`}
        onClick={() => setIsOpen((prev) => !prev)}
        className={cn(
          'inline-flex h-[42px] items-center gap-2 rounded-[10px] border px-3.5 text-sm font-medium transition-colors duration-150 cursor-pointer shadow-xs',
          isOpen
            ? 'border-brand-subtle bg-brand-light text-brand'
            : 'border-border bg-card text-secondary-text hover:bg-hover hover:text-primary-text'
        )}
      >
        <ArrowUpDown className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline text-muted-text font-normal">Sort:</span>
        <span className="truncate max-w-[140px]">{activeOption.label}</span>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            role="listbox"
            aria-label="Sort options"
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute left-0 sm:left-auto sm:right-0 z-40 mt-2 w-56 max-w-[calc(100vw-2rem)] origin-top-left sm:origin-top-right rounded-[14px] border border-border bg-card p-1.5 shadow-[var(--shadow-md)]"
          >
            {SORT_ITEMS.map((item) => {
              const isSelected = item.value === value;
              return (
                <button
                  key={item.value}
                  role="option"
                  aria-selected={isSelected}
                  type="button"
                  onClick={() => {
                    onChange?.(item.value);
                    setIsOpen(false);
                  }}
                  className={cn(
                    'flex w-full items-center justify-between gap-2 rounded-[9px] px-3 py-2 text-left text-xs font-medium transition-colors cursor-pointer',
                    isSelected
                      ? 'bg-brand-light text-brand'
                      : 'text-secondary-text hover:bg-hover hover:text-primary-text'
                  )}
                >
                  <span>{item.label}</span>
                  {isSelected && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
