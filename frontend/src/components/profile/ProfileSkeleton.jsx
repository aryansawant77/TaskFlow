import { Skeleton } from '../ui/Skeleton.jsx';

/**
 * Responsive skeleton placeholder matching the two-column Profile layout
 * for future Phase 11 API loading states.
 */
export const ProfileSkeleton = () => {
  return (
    <div
      aria-label="Loading profile"
      aria-busy="true"
      className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,32fr)_minmax(0,68fr)]"
    >
      {/* Left Column Skeleton */}
      <div className="rounded-[16px] border border-border bg-card p-6 shadow-[var(--shadow-sm)]">
        <div className="flex flex-col items-center">
          <Skeleton rounded="rounded-full" className="h-[92px] w-[92px]" />
          <Skeleton className="mt-4 h-5 w-36" />
          <Skeleton className="mt-2 h-4 w-48" />
          <Skeleton rounded="rounded-full" className="mt-3 h-7 w-40" />
        </div>

        <div className="mt-6 border-t border-border pt-5 space-y-3">
          <div className="flex items-center justify-between">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-10" />
          </div>
          <Skeleton rounded="rounded-full" className="h-2 w-full" />
          <div className="grid grid-cols-3 gap-2.5 pt-1">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        </div>
      </div>

      {/* Right Column Skeleton */}
      <div className="space-y-6">
        <div className="rounded-[16px] border border-border bg-card p-6 shadow-[var(--shadow-sm)] space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <div className="space-y-2">
              <Skeleton className="h-5 w-44" />
              <Skeleton className="h-4 w-64" />
            </div>
            <Skeleton className="h-9 w-28" />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full sm:col-span-2" />
          </div>
        </div>

        <div className="rounded-[16px] border border-border bg-card p-6 shadow-[var(--shadow-sm)] flex items-center justify-between gap-4">
          <div className="space-y-2 flex-1">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-3/4" />
          </div>
          <Skeleton className="h-10 w-36" />
        </div>

        <div className="rounded-[16px] border border-border bg-card p-6 shadow-[var(--shadow-sm)] space-y-4">
          <Skeleton className="h-5 w-32" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Skeleton className="h-36 w-full" />
            <Skeleton className="h-36 w-full" />
          </div>
        </div>
      </div>
    </div>
  );
};
