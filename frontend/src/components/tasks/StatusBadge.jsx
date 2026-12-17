import { CalendarClock, CircleAlert, CircleCheck, Clock } from 'lucide-react';
import { Badge } from '../ui/Badge.jsx';

const STATUS_CONFIG = {
  pending: {
    label: 'Pending',
    variant: 'pending',
    Icon: Clock,
  },
  completed: {
    label: 'Completed',
    variant: 'completed',
    Icon: CircleCheck,
  },
  overdue: {
    label: 'Overdue',
    variant: 'overdue',
    Icon: CircleAlert,
  },
  upcoming: {
    label: 'Upcoming',
    variant: 'upcoming',
    Icon: CalendarClock,
  },
};

/**
 * Semantic task status pill badge supporting Pending, Completed, Overdue, and Upcoming.
 */
export const StatusBadge = ({ status = 'pending', showIcon = true, className = '' }) => {
  const normalized = String(status || 'pending').toLowerCase();
  const config = STATUS_CONFIG[normalized] || STATUS_CONFIG.pending;
  const StatusIcon = config.Icon;

  return (
    <Badge variant={config.variant} className={className}>
      {showIcon && <StatusIcon className="h-3 w-3 shrink-0" aria-hidden="true" />}
      <span>{config.label}</span>
    </Badge>
  );
};
