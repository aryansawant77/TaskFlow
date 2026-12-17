import { cn } from '../../utils/cn.js';

/**
 * Reusable surface card adhering to TaskFlow 16px card radius and subtle elevation tokens.
 */
export const Card = ({ children, className = '', ...props }) => {
  return (
    <div
      className={cn(
        'rounded-[16px] border border-border bg-card shadow-[var(--shadow-sm)]',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};
