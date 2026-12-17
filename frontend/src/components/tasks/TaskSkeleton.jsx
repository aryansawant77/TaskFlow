import { Card } from '../ui/Card.jsx';
import { Skeleton, SkeletonCard } from '../ui/Skeleton.jsx';
import { VIEW_MODES } from '../../utils/taskUtils.js';

/**
 * Loading skeleton supporting both List View and Grid View layouts.
 */
export const TaskSkeleton = ({ viewMode = VIEW_MODES.LIST, count = 6 }) => {
  const items = Array.from({ length: count }, (_, idx) => idx);

  if (viewMode === VIEW_MODES.GRID) {
    return (
      <div
        aria-busy="true"
        aria-label="Loading tasks"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 sm:gap-5"
      >
        {items.map((item) => (
          <SkeletonCard key={item} className="h-48" />
        ))}
      </div>
    );
  }

  return (
    <Card aria-busy="true" aria-label="Loading tasks" className="divide-y divide-border">
      {items.map((item) => (
        <div key={item} className="flex items-center gap-4 px-4 py-4">
          <Skeleton className="h-5 w-5 rounded-[6px]" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-3 w-3/4" />
          </div>
          <Skeleton className="hidden sm:block h-6 w-20 rounded-full" />
          <Skeleton className="hidden md:block h-4 w-28" />
        </div>
      ))}
    </Card>
  );
};
