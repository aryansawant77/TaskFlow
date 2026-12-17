import { forwardRef, useId } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../utils/cn.js';

/**
 * Reusable accessible Select component compatible with React Hook Form.
 */
export const Select = forwardRef(
  (
    {
      label,
      required = false,
      options = [],
      placeholder = '',
      helpText,
      error,
      id,
      className = '',
      children,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const selectId = id || generatedId;
    const messageId = `${selectId}-message`;
    const helperContent = error || helpText;

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={selectId}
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
          <select
            ref={ref}
            id={selectId}
            required={required}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={helperContent ? messageId : undefined}
            className={cn(
              'w-full min-h-[42px] appearance-none rounded-[10px] border bg-input pl-3.5 pr-9 py-2.5 text-sm text-primary-text transition-colors cursor-pointer',
              error
                ? 'border-danger focus:border-danger'
                : 'border-border hover:border-border-strong focus:border-brand',
              'disabled:cursor-not-allowed disabled:opacity-60',
              className
            )}
            {...props}
          >
            {placeholder && (
              <option value="" disabled>
                {placeholder}
              </option>
            )}
            {options.length > 0
              ? options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))
              : children}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3 h-4 w-4 text-muted-text"
            aria-hidden="true"
          />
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

Select.displayName = 'Select';
