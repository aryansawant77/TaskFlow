import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn.js';

const SPINNER_SIZES = {
  sm: 'h-4 w-4',
  md: 'h-5 w-5',
  lg: 'h-7 w-7',
};

/**
 * Accessible loading spinner using Lucide Loader2.
 */
export const Spinner = ({ size = 'md', label = 'Loading...', className = '' }) => {
  return (
    <span role="status" aria-label={label} className="inline-flex items-center justify-center">
      <Loader2
        className={cn('animate-spin text-brand', SPINNER_SIZES[size] || SPINNER_SIZES.md, className)}
        aria-hidden="true"
      />
    </span>
  );
};
