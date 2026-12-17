import { NavLink } from 'react-router-dom';
import { Badge } from '../ui/Badge.jsx';
import { Tooltip } from '../ui/Tooltip.jsx';
import { cn } from '../../utils/cn.js';

/**
 * Reusable sidebar navigation item supporting NavLink routes and action buttons.
 * Shows an accessible tooltip on hover/focus when the desktop sidebar is collapsed.
 */
export const SidebarItem = ({
  to = null,
  end = false,
  icon: Icon,
  label,
  count = undefined,
  badgeVariant = 'neutral',
  isCollapsed = false,
  onClick = null,
  tone = 'default',
}) => {
  const showCount = typeof count === 'number' && !isCollapsed;

  const baseClasses =
    'group relative flex w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm transition-colors duration-150 cursor-pointer';

  if (to) {
    return (
      <Tooltip content={label} placement="right" disabled={!isCollapsed}>
        <NavLink
          to={to}
          end={end}
          onClick={onClick || undefined}
          aria-label={isCollapsed ? label : undefined}
          className={({ isActive }) =>
            cn(
              baseClasses,
              isCollapsed && 'justify-center px-2',
              isActive
                ? 'bg-brand-light font-medium text-brand'
                : 'font-normal text-secondary-text hover:bg-hover hover:text-primary-text'
            )
          }
        >
          {({ isActive }) => (
            <>
              {isActive && !isCollapsed && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-brand"
                />
              )}
              <Icon
                className={cn(
                  'h-[18px] w-[18px] shrink-0 transition-colors',
                  isActive
                    ? 'text-brand'
                    : 'text-muted-text group-hover:text-primary-text'
                )}
                aria-hidden="true"
              />
              {!isCollapsed && (
                <span className="min-w-0 flex-1 truncate">{label}</span>
              )}
              {showCount && (
                <Badge
                  variant={badgeVariant}
                  className="ml-auto px-2 py-0 text-[11px] font-medium tabular-nums"
                >
                  {count}
                </Badge>
              )}
            </>
          )}
        </NavLink>
      </Tooltip>
    );
  }

  return (
    <Tooltip content={label} placement="right" disabled={!isCollapsed}>
      <button
        type="button"
        onClick={onClick}
        aria-label={isCollapsed ? label : undefined}
        className={cn(
          baseClasses,
          isCollapsed && 'justify-center px-2',
          tone === 'danger'
            ? 'text-secondary-text hover:bg-danger-bg hover:text-danger'
            : 'text-secondary-text hover:bg-hover hover:text-primary-text'
        )}
      >
        <Icon
          className={cn(
            'h-[18px] w-[18px] shrink-0 transition-colors',
            tone === 'danger'
              ? 'text-muted-text group-hover:text-danger'
              : 'text-muted-text group-hover:text-primary-text'
          )}
          aria-hidden="true"
        />
        {!isCollapsed && (
          <span className="min-w-0 flex-1 truncate text-left">{label}</span>
        )}
      </button>
    </Tooltip>
  );
};
