import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { cn } from '../../utils/cn.js';

const THEME_CLASSES = {
  amber: {
    iconWrap: 'bg-[var(--color-warning-bg)] text-[var(--color-warning)]',
    accentBorder: 'hover:border-[var(--color-warning-border)]',
  },
  emerald: {
    iconWrap: 'bg-[var(--color-success-bg)] text-[var(--color-success)]',
    accentBorder: 'hover:border-[var(--color-success-border)]',
  },
  blue: {
    iconWrap: 'bg-[var(--color-info-bg)] text-[var(--color-info)]',
    accentBorder: 'hover:border-[var(--color-info-border)]',
  },
  red: {
    iconWrap: 'bg-[var(--color-danger-bg)] text-[var(--color-danger)]',
    accentBorder: 'hover:border-[var(--color-danger-border)]',
  },
};

/**
 * Clickable dashboard statistics card navigating via React Router.
 */
export const StatCard = ({
  title,
  count = 0,
  subtitle,
  icon: Icon,
  theme = 'amber',
  to,
  index = 0,
}) => {
  const styles = THEME_CLASSES[theme] || THEME_CLASSES.amber;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, delay: index * 0.04, ease: 'easeOut' }}
      className="h-full"
    >
      <Link
        to={to}
        className={cn(
          'group flex h-full flex-col justify-between rounded-[16px] border border-border bg-card p-5 sm:p-6 shadow-[var(--shadow-sm)] transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[var(--shadow-md)]',
          styles.accentBorder
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="tf-secondary-text font-medium text-secondary-text truncate">
              {title}
            </p>
            <p className="mt-2 text-3xl font-bold tracking-tight text-primary-text tabular-nums">
              {count}
            </p>
          </div>

          <span
            className={cn(
              'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px]',
              styles.iconWrap
            )}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 pt-3 border-t border-border/70">
          <span className="tf-small-label text-muted-text truncate">{subtitle}</span>
          <ArrowUpRight
            className="h-4 w-4 shrink-0 text-muted-text transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary-text"
            aria-hidden="true"
          />
        </div>
      </Link>
    </motion.div>
  );
};
