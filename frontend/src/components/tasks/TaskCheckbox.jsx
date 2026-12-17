import { motion } from 'motion/react';
import { Check } from 'lucide-react';
import { cn } from '../../utils/cn.js';

/**
 * Accessible task completion checkbox with emerald completed styling
 * and subtle Motion checkmark animation.
 */
export const TaskCheckbox = ({
  isCompleted = false,
  taskTitle = 'task',
  disabled = false,
  onToggle,
  className = '',
}) => {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={isCompleted}
      disabled={disabled}
      aria-label={
        isCompleted
          ? `Reopen "${taskTitle}"`
          : `Mark "${taskTitle}" as completed`
      }
      onClick={(e) => {
        e.stopPropagation();
        if (!disabled) {
          onToggle?.();
        }
      }}
      className={cn(
        "relative inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] border transition-colors duration-150 cursor-pointer disabled:cursor-wait disabled:opacity-60 after:absolute after:-inset-2.5 after:content-['']",
        isCompleted
          ? 'border-success bg-success text-white'
          : 'border-border-strong bg-card hover:border-brand',
        className
      )}
    >
      {isCompleted && (
        <motion.span
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.14 }}
          className="inline-flex"
        >
          <Check className="h-3.5 w-3.5 stroke-[2.8]" aria-hidden="true" />
        </motion.span>
      )}
    </button>
  );
};
