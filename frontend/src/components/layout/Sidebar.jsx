import { Link } from 'react-router-dom';
import {
  CalendarClock,
  CalendarDays,
  CircleAlert,
  CircleCheck,
  Clock,
  LayoutDashboard,
  ListTodo,
  LogOut,
  UserRound,
} from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo.jsx';
import { SidebarItem } from './SidebarItem.jsx';
import { ROUTES } from '../../utils/constants.js';
import { cn } from '../../utils/cn.js';

const SectionHeading = ({ title, isCollapsed }) => {
  if (isCollapsed) {
    return <div className="my-2 border-t border-border" aria-hidden="true" />;
  }
  return (
    <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-wider text-muted-text uppercase">
      {title}
    </p>
  );
};

/**
 * Shared navigation content used by both the persistent desktop/tablet Sidebar
 * and the sliding MobileSidebar drawer. Receives taskCounts via props.
 */
export const SidebarContent = ({
  isCollapsed = false,
  taskCounts = {},
  onNavigate = null,
  onLogoutRequest,
}) => {
  return (
    <div className="flex h-full flex-col">
      {/* Top Branding */}
      <div
        className={cn(
          'flex h-[72px] shrink-0 items-center border-b border-border px-4',
          isCollapsed ? 'justify-center px-2' : 'justify-start'
        )}
      >
        <Link
          to={ROUTES.DASHBOARD}
          onClick={onNavigate || undefined}
          className="rounded-[8px]"
          aria-label="TaskFlow Dashboard"
        >
          <BrandLogo showWordmark={!isCollapsed} size="md" />
        </Link>
      </div>

      {/* Scrollable Navigation Sections */}
      <nav
        aria-label="Primary sidebar navigation"
        className="flex-1 space-y-5 overflow-y-auto px-3 py-5"
      >
        <div>
          <SectionHeading title="WORKSPACE" isCollapsed={isCollapsed} />
          <div className="space-y-1">
            <SidebarItem
              to={ROUTES.DASHBOARD}
              icon={LayoutDashboard}
              label="Dashboard"
              isCollapsed={isCollapsed}
              onClick={onNavigate}
            />
            <SidebarItem
              to={ROUTES.TASKS}
              end
              icon={ListTodo}
              label="All Tasks"
              count={taskCounts.all}
              badgeVariant="neutral"
              isCollapsed={isCollapsed}
              onClick={onNavigate}
            />
          </div>
        </div>

        <div>
          <SectionHeading title="TASK VIEWS" isCollapsed={isCollapsed} />
          <div className="space-y-1">
            <SidebarItem
              to={ROUTES.TODAY}
              icon={CalendarDays}
              label="Today"
              count={taskCounts.today}
              badgeVariant="indigo"
              isCollapsed={isCollapsed}
              onClick={onNavigate}
            />
            <SidebarItem
              to={ROUTES.UPCOMING}
              icon={CalendarClock}
              label="Upcoming"
              count={taskCounts.upcoming}
              badgeVariant="upcoming"
              isCollapsed={isCollapsed}
              onClick={onNavigate}
            />
            <SidebarItem
              to={ROUTES.PENDING}
              icon={Clock}
              label="Pending"
              count={taskCounts.pending}
              badgeVariant="pending"
              isCollapsed={isCollapsed}
              onClick={onNavigate}
            />
            <SidebarItem
              to={ROUTES.COMPLETED}
              icon={CircleCheck}
              label="Completed"
              count={taskCounts.completed}
              badgeVariant="completed"
              isCollapsed={isCollapsed}
              onClick={onNavigate}
            />
            <SidebarItem
              to={ROUTES.OVERDUE}
              icon={CircleAlert}
              label="Overdue"
              count={taskCounts.overdue}
              badgeVariant="overdue"
              isCollapsed={isCollapsed}
              onClick={onNavigate}
            />
          </div>
        </div>
      </nav>

      {/* Bottom Account Section */}
      <div className="shrink-0 border-t border-border px-3 py-4">
        <SectionHeading title="ACCOUNT" isCollapsed={isCollapsed} />
        <div className="space-y-1">
          <SidebarItem
            to={ROUTES.PROFILE}
            icon={UserRound}
            label="Profile"
            isCollapsed={isCollapsed}
            onClick={onNavigate}
          />
          <SidebarItem
            icon={LogOut}
            label="Logout"
            tone="danger"
            isCollapsed={isCollapsed}
            onClick={() => {
              if (onNavigate) onNavigate();
              if (onLogoutRequest) onLogoutRequest();
            }}
          />
        </div>
      </div>
    </div>
  );
};

/**
 * Persistent desktop & tablet sidebar supporting expanded (250px) and collapsed (76px) modes.
 */
export const Sidebar = ({
  isCollapsed = false,
  taskCounts = {},
  onLogoutRequest,
}) => {
  return (
    <aside
      aria-label="Desktop sidebar"
      className={cn(
        'fixed inset-y-0 left-0 z-30 hidden md:flex flex-col border-r border-border bg-sidebar transition-[width] duration-200 ease-in-out',
        isCollapsed ? 'w-[76px]' : 'w-[250px]'
      )}
    >
      <SidebarContent
        isCollapsed={isCollapsed}
        taskCounts={taskCounts}
        onLogoutRequest={onLogoutRequest}
      />
    </aside>
  );
};
