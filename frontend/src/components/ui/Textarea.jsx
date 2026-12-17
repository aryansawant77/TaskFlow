import { forwardRef, useId } from 'react';
import { cn } from '../../utils/cn.js';

/**
 * Reusable accessible Textarea compatible with React Hook Form.
 */
export const Textarea = forwardRef(
  (
    {
      label,
      required = false,
      helpText,
      error,
      rows = 4,
      id,
      className = '',
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const textareaId = id || generatedId;
    const messageId = `${textareaId}-message`;
    const helperContent = error || helpText;

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={textareaId}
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

        <textarea
          ref={ref}
          id={textareaId}
          rows={rows}
          required={required}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={helperContent ? messageId : undefined}
          className={cn(
            'w-full rounded-[10px] border bg-input px-3.5 py-2.5 text-sm text-primary-text placeholder:text-muted-text transition-colors resize-y',
            error
              ? 'border-danger focus:border-danger'
              : 'border-border hover:border-border-strong focus:border-brand',
            'disabled:cursor-not-allowed disabled:opacity-60',
            className
          )}
          {...props}
        />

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

Textarea.displayName = 'Textarea';
