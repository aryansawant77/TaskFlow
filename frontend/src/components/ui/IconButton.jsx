import { forwardRef } from 'react';
import { cn } from '../../utils/cn.js';

const ICON_VARIANT_CLASSES = {
  ghost:
    'bg-transparent text-secondary-text hover:bg-hover hover:text-primary-text border border-transparent',
  outline:
    'bg-card text-secondary-text border border-border hover:bg-hover hover:text-primary-text shadow-xs',
  primary:
    'bg-brand text-brand-foreground hover:bg-brand-hover border border-transparent shadow-xs',
};

const ICON_SIZE_CLASSES = {
  sm: 'h-8 w-8 rounded-[8px]',
  md: 'h-10 w-10 rounded-[10px]',
  lg: 'h-11 w-11 rounded-[10px]',
};

/**
 * Accessible icon-only button requiring an aria-label.
 */
export const IconButton = forwardRef(
  (
    {
      children,
      label,
      variant = 'ghost',
      size = 'md',
      type = 'button',
      className = '',
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        aria-label={label}
        title={label}
        className={cn(
          'inline-flex shrink-0 items-center justify-center transition-colors duration-150 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50',
          ICON_VARIANT_CLASSES[variant] || ICON_VARIANT_CLASSES.ghost,
          ICON_SIZE_CLASSES[size] || ICON_SIZE_CLASSES.md,
          className
        )}
        {...props}
      >
        {children}
      </button>
    );
  }
);

IconButton.displayName = 'IconButton';
