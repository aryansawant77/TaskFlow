import { useState } from 'react';
import {
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { IconButton } from '../ui/IconButton.jsx';
import { Button } from '../ui/Button.jsx';
import { GlobalSearch } from './GlobalSearch.jsx';
import { ThemeToggle } from './ThemeToggle.jsx';
import { ProfileDropdown } from './ProfileDropdown.jsx';

/**
 * Sticky top navigation bar (72px height) with sidebar controls, current page title,
 * global Ctrl+K task search, theme toggle, Add Task CTA, and profile dropdown.
 */
export const Navbar = ({
  pageTitle = 'Dashboard',
  isSidebarCollapsed = false,
  onToggleSidebar,
  onOpenMobileMenu,
  mobileMenuButtonRef,
  onAddTask,
  onLogoutRequest,
  user,
}) => {
  const [showMobileSearch, setShowMobileSearch] = useState(false);

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-sidebar">
      <div className="flex h-[72px] items-center justify-between gap-3 px-4 sm:px-5 lg:px-7">
        {/* Left: Sidebar Toggle / Mobile Hamburger + Current Page Title */}
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="md:hidden">
            <IconButton
              ref={mobileMenuButtonRef}
              label="Open navigation menu"
              onClick={onOpenMobileMenu}
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </IconButton>
          </div>

          <div className="hidden md:block">
            <IconButton
              label={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              onClick={onToggleSidebar}
            >
              {isSidebarCollapsed ? (
                <PanelLeftOpen className="h-5 w-5" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="h-5 w-5" aria-hidden="true" />
              )}
            </IconButton>
          </div>

          <span className="truncate text-sm font-semibold text-primary-text sm:text-base">
            {pageTitle}
          </span>
        </div>

        {/* Center: Global Search (Desktop & Tablet) */}
        <div className="hidden md:flex flex-1 justify-center px-4">
          <GlobalSearch />
        </div>

        {/* Right: Mobile Search Trigger, Theme Toggle, Add Task, Profile */}
        <div className="flex shrink-0 items-center gap-2">
          <div className="md:hidden">
            <IconButton
              label={showMobileSearch ? 'Close search' : 'Search tasks'}
              onClick={() => setShowMobileSearch((prev) => !prev)}
            >
              {showMobileSearch ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Search className="h-5 w-5" aria-hidden="true" />
              )}
            </IconButton>
          </div>

          <ThemeToggle />

          {/* Desktop Add Task */}
          <div className="hidden sm:block">
            <Button
              variant="primary"
              size="md"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={onAddTask}
            >
              Add Task
            </Button>
          </div>

          {/* Mobile Compact Add Task */}
          <div className="sm:hidden">
            <IconButton
              label="Add Task"
              variant="primary"
              onClick={onAddTask}
            >
              <Plus className="h-5 w-5" aria-hidden="true" />
            </IconButton>
          </div>

          <ProfileDropdown user={user} onLogoutRequest={onLogoutRequest} />
        </div>
      </div>

      {/* Mobile Expandable Search Bar */}
      {showMobileSearch && (
        <div className="border-t border-border bg-sidebar px-4 py-3 md:hidden">
          <GlobalSearch
            autoFocus
            className="max-w-none"
            onSubmitted={() => setShowMobileSearch(false)}
          />
        </div>
      )}
    </header>
  );
};
