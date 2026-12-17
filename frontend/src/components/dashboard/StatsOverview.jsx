import { CalendarClock, CircleAlert, CircleCheck, Clock } from 'lucide-react';
import { StatCard } from './StatCard.jsx';
import { ROUTES } from '../../utils/constants.js';

/**
 * Four-card statistics summary row linked to the corresponding filtered task views.
 */
export const StatsOverview = ({ stats }) => {
  const cards = [
    {
      title: 'Pending Tasks',
      count: stats?.pendingTasks ?? 0,
      subtitle: 'Awaiting completion',
      icon: Clock,
      theme: 'amber',
      to: ROUTES.PENDING,
    },
    {
      title: 'Completed Tasks',
      count: stats?.completedTasks ?? 0,
      subtitle: 'Successfully finished',
      icon: CircleCheck,
      theme: 'emerald',
      to: ROUTES.COMPLETED,
    },
    {
      title: 'Upcoming Tasks',
      count: stats?.upcomingTasks ?? 0,
      subtitle: 'Due within 7 days',
      icon: CalendarClock,
      theme: 'blue',
      to: ROUTES.UPCOMING,
    },
    {
      title: 'Overdue Tasks',
      count: stats?.overdueTasks ?? 0,
      subtitle: 'Past their deadline',
      icon: CircleAlert,
      theme: 'red',
      to: ROUTES.OVERDUE,
    },
  ];

  return (
    <section
      aria-label="Task statistics overview"
      className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 xl:grid-cols-4 sm:gap-5"
    >
      {cards.map((card, index) => (
        <StatCard key={card.title} {...card} index={index} />
      ))}
    </section>
  );
};
