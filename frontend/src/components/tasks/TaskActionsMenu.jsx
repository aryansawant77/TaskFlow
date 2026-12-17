import { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Eye,
  MoreVertical,
  Pencil,
  RotateCcw,
  Trash2,
} from 'lucide-react';

const CLOSE_MENUS_EVENT = 'taskflow:close-task-menus';

/**
 * Reusable three-dot task dropdown menu ensuring only one menu is open at a time,
 * supporting outside-click, Escape, keyboard access, and dynamic complete/reopen labels.
 */
export const TaskActionsMenu = ({
  task,
  onViewDetails,
  onEditTask,
  onToggleComplete,
  onDeleteTask,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const menuId = useId();
  const containerRef = useRef(null);

  useEffect(() => {
    const handleCloseOthers = (event) => {
      if (event.detail !== menuId) {
        setIsOpen(false);
      }
    };

    window.addEventListener(CLOSE_MENUS_EVENT, handleCloseOthers);
    return () => window.removeEventListener(CLOSE_MENUS_EVENT, handleCloseOthers);
  }, [menuId]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  const handleToggleMenu = (event) => {
    event.stopPropagation();
    const nextOpen = !isOpen;
    if (nextOpen) {
      window.dispatchEvent(
        new CustomEvent(CLOSE_MENUS_EVENT, { detail: menuId })
      );
    }
    setIsOpen(nextOpen);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label={`Actions for ${task.title}`}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        onClick={handleToggleMenu}
        className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-muted-text transition-colors hover:bg-hover hover:text-primary-text cursor-pointer"
      >
        <MoreVertical className="h-4 w-4" aria-hidden="true" />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            role="menu"
            aria-label={`Actions menu for ${task.title}`}
            initial={{ opacity: 0, y: 4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 3, scale: 0.98 }}
            transition={{ duration: 0.14 }}
            className="absolute right-0 z-40 mt-1 w-48 max-w-[calc(100vw-2rem)] origin-top-right rounded-[12px] border border-border bg-card p-1.5 shadow-[var(--shadow-md)]"
          >
            <button
              role="menuitem"
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsOpen(false);
                onViewDetails?.(task);
              }}
              className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left text-xs font-medium text-secondary-text transition-colors hover:bg-hover hover:text-primary-text cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>View Details</span>
            </button>

            <button
              role="menuitem"
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsOpen(false);
                onEditTask?.(task);
              }}
              className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left text-xs font-medium text-secondary-text transition-colors hover:bg-hover hover:text-primary-text cursor-pointer"
            >
              <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Edit Task</span>
            </button>

            <button
              role="menuitem"
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsOpen(false);
                onToggleComplete?.(task._id);
              }}
              className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left text-xs font-medium text-secondary-text transition-colors hover:bg-hover hover:text-primary-text cursor-pointer"
            >
              {task.isCompleted ? (
                <>
                  <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Reopen</span>
                </>
              ) : (
                <>
                  <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Mark as Completed</span>
                </>
              )}
            </button>

            <div className="my-1 border-t border-border" />

            <button
              role="menuitem"
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsOpen(false);
                onDeleteTask?.(task);
              }}
              className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left text-xs font-medium text-danger transition-colors hover:bg-danger-bg cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Delete Task</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
