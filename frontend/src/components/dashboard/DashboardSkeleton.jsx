import { Card } from '../ui/Card.jsx';
import { Skeleton, SkeletonCard } from '../ui/Skeleton.jsx';

/**
 * Full-page loading skeleton matching the Dashboard layout geometry.
 */
export const DashboardSkeleton = () => {
  return (
    <div aria-busy="true" aria-label="Loading dashboard">
      {/* Welcome Header Skeleton */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-72" />
        </div>
        <Skeleton className="h-9 w-48" />
      </div>

      {/* Four Stat Cards Skeleton */}
      <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 xl:grid-cols-4 sm:gap-5">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>

      {/* Two-Column 65/35 Content Grid Skeleton */}
      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)] sm:gap-6">
        {/* Today's Tasks Skeleton */}
        <Card className="p-5 sm:p-6 space-y-3">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <Skeleton className="h-6 w-36" />
            <Skeleton className="h-4 w-16" />
          </div>
          {[1, 2, 3, 4].map((row) => (
            <Skeleton key={row} className="h-14 w-full rounded-[12px]" />
          ))}
        </Card>

        {/* Task Progress Chart Skeleton */}
        <Card className="flex flex-col items-center p-5 sm:p-6 space-y-4">
          <div className="w-full border-b border-border pb-4">
            <Skeleton className="h-6 w-32" />
          </div>
          <Skeleton className="h-[176px] w-[176px]" rounded="rounded-full" />
          <div className="w-full space-y-2 pt-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
          </div>
        </Card>

        {/* Upcoming Deadlines Skeleton */}
        <Card className="p-5 sm:p-6 space-y-3">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <Skeleton className="h-6 w-44" />
            <Skeleton className="h-4 w-16" />
          </div>
          {[1, 2, 3].map((row) => (
            <Skeleton key={row} className="h-14 w-full rounded-[12px]" />
          ))}
        </Card>

        {/* Priority Overview Skeleton */}
        <Card className="p-5 sm:p-6 space-y-4">
          <div className="border-b border-border pb-4">
            <Skeleton className="h-6 w-36" />
          </div>
          <Skeleton className="h-3 w-full rounded-full" />
          <Skeleton className="h-24 w-full rounded-[12px]" />
        </Card>
      </div>
    </div>
  );
};
