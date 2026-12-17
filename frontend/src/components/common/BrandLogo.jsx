import { cn } from '../../utils/cn.js';
import { APP_NAME } from '../../utils/constants.js';

/**
 * Original TaskFlow brand mark: minimal indigo rounded square with crisp checkmark
 * and optional TaskFlow wordmark.
 */
export const BrandLogo = ({ showWordmark = true, size = 'md', className = '' }) => {
  const iconSizes = {
    sm: 'h-7 w-7 rounded-[7px]',
    md: 'h-9 w-9 rounded-[9px]',
    lg: 'h-11 w-11 rounded-[11px]',
  };

  const textSizes = {
    sm: 'text-base',
    md: 'text-lg',
    lg: 'text-xl',
  };

  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <span
        className={cn(
          'inline-flex shrink-0 items-center justify-center bg-[#4F46E5] shadow-xs',
          iconSizes[size] || iconSizes.md
        )}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="h-[58%] w-[58%]"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M5.5 12.5L10 17L18.5 7.5"
            stroke="#FFFFFF"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      {showWordmark && (
        <span
          className={cn(
            'font-bold tracking-tight text-primary-text',
            textSizes[size] || textSizes.md
          )}
        >
          {APP_NAME}
        </span>
      )}
    </div>
  );
};
