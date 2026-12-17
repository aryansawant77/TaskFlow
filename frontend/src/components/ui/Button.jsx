import { cn } from '../../utils/cn.js';
import { Spinner } from './Spinner.jsx';

const VARIANT_CLASSES = {
  primary:
    'bg-brand text-brand-foreground hover:bg-brand-hover border border-transparent shadow-xs',
  secondary:
    'bg-brand-light text-brand hover:bg-brand-subtle border border-transparent',
  outline:
    'bg-card text-primary-text border border-border hover:bg-hover shadow-xs',
  ghost:
    'bg-transparent text-secondary-text hover:bg-hover hover:text-primary-text border border-transparent',
  danger:
    'bg-danger text-white hover:opacity-90 border border-transparent shadow-xs',
};

const SIZE_CLASSES = {
  sm: 'min-h-[34px] px-3 py-1.5 text-xs',
  md: 'min-h-[40px] px-4 py-2 text-sm',
  lg: 'min-h-[44px] px-5 py-2.5 text-sm',
  icon: 'h-10 w-10 p-0',
};

/**
 * Reusable accessible button supporting 5 variants, 4 sizes, icons, loading,
 * fullWidth, and disabled states.
 */
export const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  isLoading = false,
  disabled = false,
  leftIcon = null,
  rightIcon = null,
  fullWidth = false,
  className = '',
  ...props
}) => {
  const isDisabled = disabled || isLoading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={isLoading || undefined}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-[10px] font-medium transition-colors duration-150 cursor-pointer disabled:cursor-not-allowed disabled:opacity-55 select-none',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
        SIZE_CLASSES[size] || SIZE_CLASSES.md,
        fullWidth && 'w-full',
        className
      )}
      {...props}
    >
      {isLoading ? (
        <Spinner
          size="sm"
          label="Processing"
          className={variant === 'primary' || variant === 'danger' ? 'text-current' : ''}
        />
      ) : (
        leftIcon && <span className="inline-flex shrink-0" aria-hidden="true">{leftIcon}</span>
      )}
      {children}
      {!isLoading && rightIcon && (
        <span className="inline-flex shrink-0" aria-hidden="true">{rightIcon}</span>
      )}
    </button>
  );
};
