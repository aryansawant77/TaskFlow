import { cn } from '../../utils/cn.js';

const BADGE_STYLES = {
  high: 'bg-[var(--color-priority-high-bg)] text-[var(--color-priority-high-text)] border-[var(--color-priority-high-border)]',
  medium:
    'bg-[var(--color-priority-medium-bg)] text-[var(--color-priority-medium-text)] border-[var(--color-priority-medium-border)]',
  low: 'bg-[var(--color-priority-low-bg)] text-[var(--color-priority-low-text)] border-[var(--color-priority-low-border)]',
  pending:
    'bg-[var(--color-warning-bg)] text-[var(--color-warning)] border-[var(--color-warning-border)]',
  completed:
    'bg-[var(--color-success-bg)] text-[var(--color-success)] border-[var(--color-success-border)]',
  overdue:
    'bg-[var(--color-danger-bg)] text-[var(--color-danger)] border-[var(--color-danger-border)]',
  upcoming:
    'bg-[var(--color-info-bg)] text-[var(--color-info)] border-[var(--color-info-border)]',
  indigo: 'bg-brand-light text-brand border-brand-subtle',
  neutral: 'bg-hover text-secondary-text border-border',
};

/**
 * Pill-shaped semantic badge supporting priority, status, and count variants.
 */
export const Badge = ({ children, variant = 'neutral', className = '' }) => {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 tf-small-label',
        BADGE_STYLES[variant] || BADGE_STYLES.neutral,
        className
      )}
    >
      {children}
    </span>
  );
};
