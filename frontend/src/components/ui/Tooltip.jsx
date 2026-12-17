import { useState } from 'react';
import { cn } from '../../utils/cn.js';

const PLACEMENT_CLASSES = {
  right: 'left-full top-1/2 -translate-y-1/2 ml-2.5',
  top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
  bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
};

/**
 * Accessible hover and focus tooltip for compact controls and collapsed sidebar links.
 */
export const Tooltip = ({
  content,
  placement = 'right',
  disabled = false,
  children,
  className = '',
}) => {
  const [visible, setVisible] = useState(false);

  if (disabled || !content) {
    return children;
  }

  return (
    <div
      className={cn('relative inline-flex w-full', className)}
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
    >
      {children}
      {visible && (
        <span
          role="tooltip"
          className={cn(
            'pointer-events-none absolute z-50 whitespace-nowrap rounded-[8px] border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-primary-text shadow-[var(--shadow-md)]',
            PLACEMENT_CLASSES[placement] || PLACEMENT_CLASSES.right
          )}
        >
          {content}
        </span>
      )}
    </div>
  );
};
