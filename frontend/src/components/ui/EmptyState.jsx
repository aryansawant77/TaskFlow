import { cn } from '../../utils/cn.js';

/**
 * Subtle empty state panel supporting a Lucide icon, title, description,
 * and optional call-to-action element.
 */
export const EmptyState = ({
  icon: Icon = null,
  title,
  description,
  action = null,
  className = '',
}) => {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-[16px] border border-dashed border-border bg-card px-6 py-12 text-center',
        className
      )}
    >
      {Icon && (
        <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-[12px] bg-brand-light text-brand">
          <Icon className="h-6 w-6" aria-hidden="true" />
        </div>
      )}
      <h2 className="tf-card-heading text-primary-text">{title}</h2>
      {description && (
        <p className="mt-1.5 max-w-md tf-secondary-text text-secondary-text">
          {description}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
};
