import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, LogOut, Moon, Sun, UserRound } from 'lucide-react';
import { Avatar } from '../ui/Avatar.jsx';
import { useTheme } from '../../hooks/useTheme.js';
import { ROUTES } from '../../utils/constants.js';
import { cn } from '../../utils/cn.js';

/**
 * Accessible profile menu dropdown with outside-click & Escape handling,
 * theme switching, profile navigation, and logout confirmation trigger.
 */
export const ProfileDropdown = ({
  user = null,
  onLogoutRequest,
}) => {
  const displayName = user?.name?.trim() || 'Account';
  const displayEmail = user?.email?.trim() || '';
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);
  const { isDark, toggleTheme } = useTheme();

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-label="Open account menu"
        className="inline-flex items-center gap-2 rounded-full border border-border bg-card p-1 pr-2 transition-colors duration-150 hover:bg-hover cursor-pointer"
      >
        <Avatar name={displayName} size="sm" />
        <span className="hidden lg:inline-block max-w-[120px] truncate text-sm font-medium text-primary-text">
          {displayName}
        </span>
        <ChevronDown
          className={cn(
            'hidden sm:block h-4 w-4 text-muted-text transition-transform duration-150',
            isOpen && 'rotate-180'
          )}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            role="menu"
            aria-label="Account menu"
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="absolute right-0 mt-2 w-64 max-w-[calc(100vw-2rem)] origin-top-right rounded-[16px] border border-border bg-card p-2 shadow-[var(--shadow-md)] z-50"
          >
            {/* User Header */}
            <div className="flex items-center gap-3 rounded-[10px] px-2.5 py-2.5 border-b border-border mb-1.5">
              <Avatar name={displayName} size="md" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-primary-text">
                  {displayName}
                </p>
                {displayEmail && (
                  <p className="truncate tf-small-label text-muted-text">
                    {displayEmail}
                  </p>
                )}
              </div>
            </div>

            {/* Menu Items */}
            <Link
              role="menuitem"
              to={ROUTES.PROFILE}
              onClick={() => setIsOpen(false)}
              className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-sm text-secondary-text transition-colors hover:bg-hover hover:text-primary-text"
            >
              <UserRound className="h-4 w-4 text-muted-text" aria-hidden="true" />
              <span>My Profile</span>
            </Link>

            <button
              role="menuitem"
              type="button"
              onClick={() => {
                toggleTheme();
              }}
              className="flex w-full items-center justify-between rounded-[10px] px-3 py-2 text-sm text-secondary-text transition-colors hover:bg-hover hover:text-primary-text cursor-pointer"
            >
              <span className="inline-flex items-center gap-2.5">
                {isDark ? (
                  <Sun className="h-4 w-4 text-warning" aria-hidden="true" />
                ) : (
                  <Moon className="h-4 w-4 text-brand" aria-hidden="true" />
                )}
                <span>Appearance</span>
              </span>
              <span className="tf-small-label text-muted-text">
                {isDark ? 'Dark' : 'Light'}
              </span>
            </button>

            <div className="my-1.5 border-t border-border" />

            <button
              role="menuitem"
              type="button"
              onClick={() => {
                setIsOpen(false);
                if (onLogoutRequest) onLogoutRequest();
              }}
              className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-sm text-danger transition-colors hover:bg-danger-bg cursor-pointer"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Logout</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
