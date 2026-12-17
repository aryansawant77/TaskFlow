import { Flag } from 'lucide-react';
import { Badge } from '../ui/Badge.jsx';

const PRIORITY_CONFIG = {
  low: {
    label: 'Low',
    variant: 'low',
  },
  medium: {
    label: 'Medium',
    variant: 'medium',
  },
  high: {
    label: 'High',
    variant: 'high',
  },
};

/**
 * Semantic priority pill badge (Low = Green, Medium = Amber, High = Red)
 * with readable text and icon so meaning never relies solely on color.
 */
export const PriorityBadge = ({ priority = 'medium', showIcon = true, className = '' }) => {
  const normalized = String(priority || 'medium').toLowerCase();
  const config = PRIORITY_CONFIG[normalized] || PRIORITY_CONFIG.medium;

  return (
    <Badge variant={config.variant} className={className}>
      {showIcon && <Flag className="h-3 w-3 shrink-0" aria-hidden="true" />}
      <span>{config.label}</span>
    </Badge>
  );
};
