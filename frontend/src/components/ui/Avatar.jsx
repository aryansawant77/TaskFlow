import { cn } from '../../utils/cn.js';

const AVATAR_SIZES = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-9 w-9 text-sm',
  lg: 'h-11 w-11 text-base',
  xl: 'h-[92px] w-[92px] text-2xl',
};

const getInitials = (name = '') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

/**
 * Circular initials avatar for user profile triggers and dropdown headers.
 */
export const Avatar = ({ name = '', size = 'md', className = '' }) => {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-brand-light font-semibold text-brand border border-brand-subtle select-none',
        AVATAR_SIZES[size] || AVATAR_SIZES.md,
        className
      )}
    >
      {getInitials(name)}
    </span>
  );
};
