import { Check, Info } from 'lucide-react';
import { cn } from '../../utils/cn.js';

const STRENGTH_LEVELS = [
  { label: 'Weak', textClass: 'text-danger', barClass: 'bg-danger' },
  { label: 'Fair', textClass: 'text-warning', barClass: 'bg-warning' },
  { label: 'Good', textClass: 'text-info', barClass: 'bg-info' },
  { label: 'Strong', textClass: 'text-success', barClass: 'bg-success' },
];

const evaluatePasswordStrength = (password = '') => {
  const length = password.length;
  const meetsMinLength = length >= 15;
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSymbolOrSpace = /[^A-Za-z0-9]/.test(password);

  const varietyScore = [hasLower, hasUpper, hasNumber, hasSymbolOrSpace].filter(
    Boolean
  ).length;

  let score = 0;
  if (length > 0) {
    score = 1;
    if (length >= 10 && varietyScore >= 2) score = 2;
    if (meetsMinLength && varietyScore >= 2) score = 3;
    if (meetsMinLength && (varietyScore >= 3 || length >= 20)) score = 4;
  }

  let suggestion;
  if (!meetsMinLength) {
    suggestion = `${15 - length} more character${15 - length === 1 ? '' : 's'} needed.`;
  } else if (varietyScore < 3) {
    suggestion = 'Tip: Mix uppercase letters, numbers, spaces, or symbols.';
  } else {
    suggestion = 'Great length and character variety.';
  }

  return {
    score,
    meetsMinLength,
    suggestion,
  };
};

/**
 * Advisory segmented password strength indicator compatible with backend
 * 15–128 character rules (allowing spaces and special characters).
 */
export const PasswordStrength = ({ password = '' }) => {
  const { score, meetsMinLength, suggestion } = evaluatePasswordStrength(password);
  const activeLevel = score > 0 ? STRENGTH_LEVELS[score - 1] : null;

  return (
    <div className="mt-2 space-y-2" aria-live="polite">
      {/* 4-segment visual bar */}
      <div className="flex items-center gap-2">
        <div className="grid flex-1 grid-cols-4 gap-1.5">
          {[1, 2, 3, 4].map((segment) => {
            const isFilled = score >= segment;
            return (
              <span
                key={segment}
                className={cn(
                  'h-1.5 rounded-full transition-colors duration-200',
                  isFilled && activeLevel ? activeLevel.barClass : 'bg-border'
                )}
              />
            );
          })}
        </div>
        <span
          className={cn(
            'min-w-[44px] text-right tf-small-label font-semibold',
            activeLevel ? activeLevel.textClass : 'text-muted-text'
          )}
        >
          {activeLevel ? activeLevel.label : 'Strength'}
        </span>
      </div>

      {/* Requirement + advisory tip */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <span
          className={cn(
            'inline-flex items-center gap-1.5 tf-small-label',
            meetsMinLength ? 'text-success' : 'text-muted-text'
          )}
        >
          {meetsMinLength ? (
            <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          )}
          Use at least 15 characters.
        </span>

        {password.length > 0 && (
          <span className="text-[11px] text-muted-text">{suggestion}</span>
        )}
      </div>
    </div>
  );
};
