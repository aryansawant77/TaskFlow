import { cn } from '../../utils/cn.js';

/**
 * Reusable skeleton placeholder block for loading states.
 */
export const Skeleton = ({ className = '', rounded = 'rounded-[10px]' }) => {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulse bg-hover', rounded, className)}
    />
  );
};

export const SkeletonCard = ({ className = '' }) => {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'rounded-[16px] border border-border bg-card p-5 space-y-3',
        className
      )}
    >
      <Skeleton className="h-4 w-1/3" />
      <Skeleton className="h-6 w-2/3" />
      <Skeleton className="h-3.5 w-1/2" />
    </div>
  );
};
