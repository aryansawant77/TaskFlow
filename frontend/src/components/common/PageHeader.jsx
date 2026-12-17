import { cn } from '../../utils/cn.js';

/**
 * Consistent page title, subtitle, and optional right-hand action bar.
 */
export const PageHeader = ({ title, subtitle = '', actions = null, className = '' }) => {
  return (
    <div
      className={cn(
        'mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between',
        className
      )}
    >
      <div className="min-w-0">
        <h1 className="tf-page-title text-primary-text truncate">{title}</h1>
        {subtitle && (
          <p className="mt-1 tf-secondary-text text-secondary-text">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
};
