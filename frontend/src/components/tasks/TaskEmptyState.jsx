import {
  CalendarClock,
  CalendarDays,
  CircleAlert,
  CircleCheck,
  Clock,
  ListTodo,
  Plus,
} from 'lucide-react';
import { EmptyState } from '../ui/EmptyState.jsx';
import { Button } from '../ui/Button.jsx';

const EMPTY_CONFIG = {
  all: {
    icon: ListTodo,
    title: 'No tasks yet',
    description: 'Create your first task to get started.',
    showCreateAction: true,
  },
  today: {
    icon: CalendarDays,
    title: 'Nothing scheduled for today',
    description: 'Tasks due today will appear here so you can focus on what matters most.',
    showCreateAction: true,
  },
  upcoming: {
    icon: CalendarClock,
    title: 'No upcoming deadlines',
    description: 'Incomplete tasks due within the next seven days will appear here.',
    showCreateAction: true,
  },
  pending: {
    icon: Clock,
    title: "You're all caught up",
    description: 'There are no pending tasks awaiting completion.',
    showCreateAction: false,
  },
  completed: {
    icon: CircleCheck,
    title: 'No completed tasks yet',
    description: 'Tasks you mark as completed will appear here for easy review or reopening.',
    showCreateAction: false,
  },
  overdue: {
    icon: CircleAlert,
    title: 'No overdue tasks',
    description: "You're on track with your deadlines.",
    showCreateAction: false,
  },
};

/**
 * Reusable category-aware task empty state.
 */
export const TaskEmptyState = ({ category = 'all', onAddTask }) => {
  const config = EMPTY_CONFIG[category] || EMPTY_CONFIG.all;

  return (
    <EmptyState
      icon={config.icon}
      title={config.title}
      description={config.description}
      action={
        config.showCreateAction && onAddTask ? (
          <Button
            variant="primary"
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={onAddTask}
          >
            Create Task
          </Button>
        ) : null
      }
    />
  );
};
