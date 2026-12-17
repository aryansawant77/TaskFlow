import { forwardRef, useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { cn } from '../../utils/cn.js';

/**
 * Reusable accessible Input component supporting icons, validation errors,
 * help text, password visibility toggle, and React Hook Form forwarding.
 */
export const Input = forwardRef(
  (
    {
      label,
      required = false,
      hint,
      helpText,
      error,
      type = 'text',
      leftIcon = null,
      rightIcon = null,
      id,
      className = '',
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const inputId = id || generatedId;
    const messageId = `${inputId}-message`;
    const [showPassword, setShowPassword] = useState(false);

    const isPassword = type === 'password';
    const resolvedType = isPassword && showPassword ? 'text' : type;
    const helperContent = error || helpText || hint;

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="mb-1.5 block tf-secondary-text font-medium text-primary-text"
          >
            {label}
            {required && (
              <span className="ml-1 text-danger" aria-hidden="true">
                *
              </span>
            )}
          </label>
        )}

        <div className="relative flex items-center">
          {leftIcon && (
            <span
              className="pointer-events-none absolute left-3.5 inline-flex text-muted-text"
              aria-hidden="true"
            >
              {leftIcon}
            </span>
          )}

          <input
            ref={ref}
            id={inputId}
            type={resolvedType}
            required={required}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={helperContent ? messageId : undefined}
            className={cn(
              'w-full min-h-[42px] rounded-[10px] border bg-input py-2.5 text-sm text-primary-text placeholder:text-muted-text transition-colors',
              leftIcon ? 'pl-10' : 'pl-3.5',
              isPassword || rightIcon ? 'pr-10' : 'pr-3.5',
              error
                ? 'border-danger focus:border-danger'
                : 'border-border hover:border-border-strong focus:border-brand',
              'disabled:cursor-not-allowed disabled:opacity-60',
              className
            )}
            {...props}
          />

          {isPassword ? (
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2.5 inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-muted-text transition-colors hover:bg-hover hover:text-primary-text cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          ) : (
            rightIcon && (
              <span
                className="pointer-events-none absolute right-3.5 inline-flex text-muted-text"
                aria-hidden="true"
              >
                {rightIcon}
              </span>
            )
          )}
        </div>

        {helperContent && (
          <p
            id={messageId}
            role={error ? 'alert' : undefined}
            className={cn(
              'mt-1.5 tf-small-label',
              error ? 'text-danger' : 'text-muted-text'
            )}
          >
            {helperContent}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
