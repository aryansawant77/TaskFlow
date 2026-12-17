import { Suspense, lazy, useMemo, useState } from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';
import { WelcomeHeader } from '../components/dashboard/WelcomeHeader.jsx';
import { StatsOverview } from '../components/dashboard/StatsOverview.jsx';
import { TodayTasks } from '../components/dashboard/TodayTasks.jsx';
import { UpcomingDeadlines } from '../components/dashboard/UpcomingDeadlines.jsx';
import { PriorityOverview } from '../components/dashboard/PriorityOverview.jsx';
import { DashboardSkeleton } from '../components/dashboard/DashboardSkeleton.jsx';
import { DashboardEmptyState } from '../components/dashboard/DashboardEmptyState.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useTaskUi } from '../hooks/useTaskUi.js';
import { useTaskStats } from '../hooks/useTaskStats.js';
import { useTasks } from '../hooks/useTasks.js';
import { useToggleTaskCompletion } from '../hooks/useTaskMutations.js';
import { useTimeBoundarySync } from '../hooks/useTimeBoundarySync.js';

const TaskProgressChart = lazy(() =>
  import('../components/dashboard/TaskProgressChart.jsx').then((m) => ({
    default: m.TaskProgressChart,
  }))
);

const ChartSkeletonFallback = () => (
  <Card className="flex h-full flex-col items-center p-5 sm:p-6 space-y-4">
    <div className="w-full border-b border-border pb-4">
      <Skeleton className="h-6 w-32" />
    </div>
    <Skeleton className="my-4 h-[200px] w-[200px]" rounded="rounded-full" />
    <div className="w-full space-y-2 pt-2">
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-full" />
    </div>
  </Card>
);

const TODAY_PREVIEW_PARAMS = {
  due: 'today',
  sort: 'nearest',
  page: 1,
  limit: 5,
};

const UPCOMING_PREVIEW_PARAMS = {
  status: 'upcoming',
  sort: 'nearest',
  page: 1,
  limit: 4,
};

export const Dashboard = () => {
  const { user } = useAuth();
  const {
    openCreateModal,
    openDetailsModal,
    openEditModal,
    openDeleteDialog,
  } = useTaskUi();

  const [now, setNow] = useState(() => new Date());

  const statsQuery = useTaskStats();
  const stats = statsQuery.data?.stats || null;
  const hasAnyTasks = (stats?.totalTasks ?? 0) > 0;

  const todayQuery = useTasks(TODAY_PREVIEW_PARAMS, {
    enabled: hasAnyTasks,
  });
  const upcomingQuery = useTasks(UPCOMING_PREVIEW_PARAMS, {
    enabled: hasAnyTasks,
  });

  const { toggleTask, pendingTaskIds } = useToggleTaskCompletion();

  const todayTaskList = useMemo(
    () => todayQuery.data?.tasks || [],
    [todayQuery.data?.tasks]
  );
  const upcomingDeadlines = useMemo(
    () => upcomingQuery.data?.tasks || [],
    [upcomingQuery.data?.tasks]
  );

  // Schedule single targeted invalidation when the next visible deadline passes
  const nextDeadlineIso = useMemo(() => {
    const nowMs = now.getTime();
    const candidates = [...todayTaskList, ...upcomingDeadlines]
      .filter((t) => !t.isCompleted && t.dueDate)
      .map((t) => ({ iso: t.dueDate, ms: new Date(t.dueDate).getTime() }))
      .filter((item) => Number.isFinite(item.ms) && item.ms > nowMs)
      .sort((a, b) => a.ms - b.ms);
    return candidates[0]?.iso || null;
  }, [todayTaskList, upcomingDeadlines, now]);

  useTimeBoundarySync({
    enableMidnight: false,
    enableInactivity: false,
    nextDeadlineIso,
    onBoundaryTick: () => setNow(new Date()),
  });

  if (statsQuery.isLoading) {
    return <DashboardSkeleton />;
  }

  if (statsQuery.isError) {
    return (
      <Card
        role="alert"
        className="mx-auto max-w-lg p-6 text-center sm:p-8"
      >
        <div className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-[12px] bg-danger-bg text-danger">
          <AlertCircle className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="tf-section-heading text-primary-text">
          Unable to load dashboard
        </h1>
        <p className="mt-2 tf-secondary-text text-secondary-text">
          {statsQuery.error?.message ||
            'We could not load your workspace overview. Please try again.'}
        </p>
        <div className="mt-5 flex justify-center">
          <Button
            variant="primary"
            onClick={() => {
              void statsQuery.refetch();
            }}
            leftIcon={<RotateCcw className="h-4 w-4" />}
          >
            Retry
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div>
      <WelcomeHeader user={user} stats={stats} now={now} />

      {!hasAnyTasks ? (
        <DashboardEmptyState onAddTask={openCreateModal} />
      ) : (
        <div className="space-y-5 sm:space-y-6">
          <StatsOverview stats={stats} />

          {/* Main 65% / 35% Two-Column Desktop Grid */}
          <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)] sm:gap-6">
            <TodayTasks
              tasks={todayTaskList}
              pendingTodayCount={stats?.todayTasks ?? 0}
              totalTodayCount={todayQuery.data?.pagination?.totalTasks ?? 0}
              pendingTaskIds={pendingTaskIds}
              isLoading={todayQuery.isLoading}
              isError={todayQuery.isError}
              errorMessage={todayQuery.error?.message}
              onRetry={() => void todayQuery.refetch()}
              onToggleComplete={toggleTask}
              onViewTask={openDetailsModal}
              onEditTask={openEditModal}
              onDeleteTask={openDeleteDialog}
            />

            <Suspense fallback={<ChartSkeletonFallback />}>
              <TaskProgressChart stats={stats} />
            </Suspense>

            <UpcomingDeadlines
              tasks={upcomingDeadlines}
              now={now}
              isLoading={upcomingQuery.isLoading}
              isError={upcomingQuery.isError}
              errorMessage={upcomingQuery.error?.message}
              onRetry={() => void upcomingQuery.refetch()}
              onViewTask={openDetailsModal}
            />

            <PriorityOverview stats={stats} />
          </div>
        </div>
      )}
    </div>
  );
};
