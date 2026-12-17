import { Cell, Pie, PieChart } from 'recharts';
import { Card } from '../ui/Card.jsx';

/**
 * Circular doughnut completion chart displaying Completed vs Pending tasks
 * (mutually exclusive subsets summing to Total Tasks).
 */
export const TaskProgressChart = ({ stats }) => {
  const totalTasks = Number.isFinite(stats?.totalTasks) ? Math.max(0, stats.totalTasks) : 0;
  const completedTasks = Number.isFinite(stats?.completedTasks)
    ? Math.max(0, Math.min(totalTasks, stats.completedTasks))
    : 0;
  const pendingTasks = Number.isFinite(stats?.pendingTasks)
    ? Math.max(0, stats.pendingTasks)
    : Math.max(0, totalTasks - completedTasks);

  const rawPercentage =
    totalTasks === 0
      ? 0
      : Number.isFinite(stats?.completionPercentage)
        ? stats.completionPercentage
        : Math.round((completedTasks / totalTasks) * 100 * 100) / 100;

  const completionPercentage = Math.max(0, Math.min(100, rawPercentage));

  const displayPercent = Number.isInteger(completionPercentage)
    ? completionPercentage
    : completionPercentage.toFixed(1);

  const chartData =
    totalTasks === 0
      ? [{ name: 'Empty', value: 1, color: 'var(--color-border)' }]
      : [
          { name: 'Completed', value: completedTasks, color: 'var(--color-primary)' },
          { name: 'Pending', value: pendingTasks, color: 'var(--color-border)' },
        ];

  return (
    <Card className="flex h-full flex-col p-5 sm:p-6">
      <div className="border-b border-border pb-4">
        <h2 className="tf-card-heading text-primary-text">Task Progress</h2>
        <p className="mt-0.5 tf-small-label text-muted-text">
          Overall completion across your workspace
        </p>
      </div>

      {/* Accessible text summary */}
      <p className="sr-only">
        {displayPercent}% completed: {completedTasks} of {totalTasks} tasks completed,{' '}
        {pendingTasks} pending.
      </p>

      {/* Doughnut Chart */}
      <div className="my-6 flex flex-1 items-center justify-center">
        <div className="relative flex h-[200px] w-[200px] items-center justify-center">
          <PieChart width={200} height={200}>
            <Pie
              data={chartData}
              dataKey="value"
              cx="50%"
              cy="50%"
              innerRadius={66}
              outerRadius={88}
              startAngle={90}
              endAngle={-270}
              stroke="none"
              paddingAngle={totalTasks > 0 && completedTasks > 0 && pendingTasks > 0 ? 3 : 0}
              cornerRadius={totalTasks > 0 && completedTasks > 0 && pendingTasks > 0 ? 6 : 0}
              isAnimationActive
              animationDuration={450}
            >
              {chartData.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Pie>
          </PieChart>

          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-2xl sm:text-[26px] font-bold tracking-tight text-primary-text tabular-nums">
              {displayPercent}%
            </span>
            <span className="tf-small-label text-muted-text">Completed</span>
          </div>
        </div>
      </div>

      {/* Mutually Exclusive Count Breakdown */}
      <div className="mt-auto space-y-2.5 border-t border-border pt-4">
        <div className="flex items-center justify-between text-sm">
          <span className="text-secondary-text">Total Tasks</span>
          <span className="font-semibold text-primary-text tabular-nums">{totalTasks}</span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="inline-flex items-center gap-2 text-secondary-text">
            <span className="h-2.5 w-2.5 rounded-full bg-brand" aria-hidden="true" />
            Completed
          </span>
          <span className="font-semibold text-primary-text tabular-nums">{completedTasks}</span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="inline-flex items-center gap-2 text-secondary-text">
            <span className="h-2.5 w-2.5 rounded-full bg-border-strong" aria-hidden="true" />
            Pending
          </span>
          <span className="font-semibold text-primary-text tabular-nums">{pendingTasks}</span>
        </div>
      </div>
    </Card>
  );
};
