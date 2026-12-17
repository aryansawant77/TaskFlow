import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../hooks/useTheme.js';
import { cn } from '../../utils/cn.js';

/**
 * Accessible light/dark mode toggle button using Lucide Sun and Moon icons.
 */
export const ThemeToggle = ({ className = '', showLabel = false }) => {
  const { isDark, toggleTheme } = useTheme();
  const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex min-h-[40px] items-center justify-center gap-2 rounded-[10px] border border-border bg-card px-2.5 py-2 text-sm font-medium text-secondary-text shadow-xs transition-colors duration-150 hover:bg-hover hover:text-primary-text cursor-pointer',
        showLabel && 'px-3',
        className
      )}
    >
      {isDark ? (
        <Sun className="h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
      )}
      {showLabel && <span>{isDark ? 'Light' : 'Dark'}</span>}
    </button>
  );
};
