import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import toast from 'react-hot-toast';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Sidebar } from '../components/layout/Sidebar.jsx';
import { MobileSidebar } from '../components/layout/MobileSidebar.jsx';
import { Navbar } from '../components/layout/Navbar.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/Button.jsx';
import { DeleteTaskDialog } from '../components/tasks/DeleteTaskDialog.jsx';

const TaskModal = lazy(() =>
  import('../components/tasks/TaskModal.jsx').then((m) => ({
    default: m.TaskModal,
  }))
);
const TaskDetailsModal = lazy(() =>
  import('../components/tasks/TaskDetailsModal.jsx').then((m) => ({
    default: m.TaskDetailsModal,
  }))
);
import { useAuth } from '../hooks/useAuth.js';
import { useTaskUi } from '../hooks/useTaskUi.js';
import { mapStatsToSidebarCounts } from '../utils/dashboardUtils.js';
import { useTaskStats } from '../hooks/useTaskStats.js';
import { useTimeBoundarySync } from '../hooks/useTimeBoundarySync.js';
import {
  useCreateTask,
  useDeleteTask,
  useToggleTaskCompletion,
  useUpdateTask,
} from '../hooks/useTaskMutations.js';
import { ROUTES } from '../utils/constants.js';
import { cn } from '../utils/cn.js';

const SIDEBAR_STORAGE_KEY = 'taskflow-sidebar-collapsed';

const ROUTE_TITLES = {
  [ROUTES.DASHBOARD]: 'Dashboard',
  [ROUTES.TASKS]: 'All Tasks',
  [ROUTES.TODAY]: 'Today',
  [ROUTES.UPCOMING]: 'Upcoming',
  [ROUTES.PENDING]: 'Pending',
  [ROUTES.COMPLETED]: 'Completed',
  [ROUTES.OVERDUE]: 'Overdue',
  [ROUTES.PROFILE]: 'Profile',
};

const getInitialSidebarCollapsed = () => {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
};

/**
 * Primary application shell connecting AuthContext, TaskUiContext modals,
 * and live TanStack Query task mutations across Sidebar, Navbar, and Outlet routes.
 */
export const DashboardLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(getInitialSidebarCollapsed);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [hasLoadedTaskModal, setHasLoadedTaskModal] = useState(false);
  const [hasLoadedDetailsModal, setHasLoadedDetailsModal] = useState(false);
  const mobileMenuButtonRef = useRef(null);

  useTimeBoundarySync({
    onBoundaryTick: () => setNow(new Date()),
  });

  const { data: statsData } = useTaskStats();
  const sidebarCounts = mapStatsToSidebarCounts(statsData?.stats);

  const {
    user,
    logout,
    isLoggingOut,
    logoutError,
    clearLogoutError,
  } = useAuth();

  const {
    isLogoutDialogOpen,
    openLogoutDialog,
    closeLogoutDialog,
    isTaskModalOpen,
    editingTask,
    viewingTaskId,
    deletingTask,
    openCreateModal,
    openEditModal,
    closeTaskModal,
    closeDetailsModal,
    openDeleteDialog,
    closeDeleteDialog,
  } = useTaskUi();

  if (isTaskModalOpen && !hasLoadedTaskModal) {
    setHasLoadedTaskModal(true);
  }
  if (viewingTaskId && !hasLoadedDetailsModal) {
    setHasLoadedDetailsModal(true);
  }

  const createTaskMutation = useCreateTask();
  const updateTaskMutation = useUpdateTask();
  const deleteTaskMutation = useDeleteTask();
  const { toggleTask, pendingTaskIds } = useToggleTaskCompletion();

  useEffect(() => {
    try {
      window.localStorage.setItem(
        SIDEBAR_STORAGE_KEY,
        String(isSidebarCollapsed)
      );
    } catch {
      // Ignore storage write errors
    }
  }, [isSidebarCollapsed]);

  const handleToggleSidebar = useCallback(() => {
    setIsSidebarCollapsed((prev) => !prev);
  }, []);

  const handleOpenLogoutDialog = useCallback(() => {
    openLogoutDialog();
  }, [openLogoutDialog]);

  const handleConfirmLogout = useCallback(async () => {
    const result = await logout();
    closeLogoutDialog();
    if (result?.success) {
      setIsMobileMenuOpen(false);
      toast.success('Signed out successfully.');
      navigate(ROUTES.LOGIN, { replace: true });
    }
  }, [logout, closeLogoutDialog, navigate]);

  const handleCreateTask = useCallback(
    (payload) => createTaskMutation.mutateAsync(payload),
    [createTaskMutation]
  );

  const handleUpdateTask = useCallback(
    (taskId, payload) => updateTaskMutation.mutateAsync({ taskId, payload }),
    [updateTaskMutation]
  );

  const handleConfirmDeleteTask = useCallback(
    async (taskId) => {
      try {
        await deleteTaskMutation.mutateAsync(taskId);
        closeDeleteDialog();
        if (viewingTaskId === taskId) {
          closeDetailsModal();
        }
      } catch {
        // Error toast surfaced by useDeleteTask; dialog stays open for retry/cancel
      }
    },
    [deleteTaskMutation, closeDeleteDialog, closeDetailsModal, viewingTaskId]
  );

  const pageTitle = ROUTE_TITLES[location.pathname] || 'TaskFlow';

  return (
    <div className="min-h-screen bg-app text-primary-text">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[10px] focus:bg-brand focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-brand-foreground focus:shadow-md"
      >
        Skip to main content
      </a>

      {/* Persistent Desktop & Tablet Sidebar */}
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        taskCounts={sidebarCounts}
        onLogoutRequest={handleOpenLogoutDialog}
      />

      {/* Mobile Drawer Navigation */}
      <MobileSidebar
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
        returnFocusRef={mobileMenuButtonRef}
        taskCounts={sidebarCounts}
        onLogoutRequest={handleOpenLogoutDialog}
      />

      {/* Content Area shifted cleanly beside sidebar on md+ */}
      <div
        className={cn(
          'flex min-h-screen flex-col transition-[padding-left] duration-200 ease-in-out',
          isSidebarCollapsed ? 'md:pl-[76px]' : 'md:pl-[250px]'
        )}
      >
        <Navbar
          pageTitle={pageTitle}
          isSidebarCollapsed={isSidebarCollapsed}
          onToggleSidebar={handleToggleSidebar}
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
          mobileMenuButtonRef={mobileMenuButtonRef}
          onAddTask={openCreateModal}
          onLogoutRequest={handleOpenLogoutDialog}
          user={user}
        />

        <main id="main-content" tabIndex={-1} className="flex-1 p-4 sm:p-5 lg:p-7 outline-none">
          {logoutError ? (
            <div className="mx-auto mt-10 max-w-md">
              <Card role="alert" className="p-6 text-center sm:p-8">
                <div className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-[12px] bg-danger-bg text-danger">
                  <AlertTriangle className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="tf-section-heading text-primary-text">
                  Sign Out Interrupted
                </h2>
                <p className="mt-2 tf-secondary-text text-secondary-text">
                  {logoutError}
                </p>
                <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
                  <Button
                    variant="danger"
                    isLoading={isLoggingOut}
                    leftIcon={<RefreshCw className="h-4 w-4" />}
                    onClick={handleConfirmLogout}
                  >
                    Retry Sign Out
                  </Button>
                  <Button
                    variant="outline"
                    disabled={isLoggingOut}
                    onClick={clearLogoutError}
                  >
                    Return to Workspace
                  </Button>
                </div>
              </Card>
            </div>
          ) : (
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              className="w-full"
            >
              <Outlet />
            </motion.div>
          )}
        </main>
      </div>

      {/* Reusable Logout Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isLogoutDialogOpen}
        onClose={() => {
          if (!isLoggingOut) closeLogoutDialog();
        }}
        onConfirm={handleConfirmLogout}
        title="Sign out of TaskFlow?"
        description="Signing out will end your active sessions. You will need to sign in again to access your tasks."
        confirmLabel="Sign Out"
        cancelLabel="Cancel"
        variant="danger"
        isLoading={isLoggingOut}
      />

      {/* Shared Create / Edit Task Modal (loaded lazily on first open, kept mounted for exit animation) */}
      <Suspense fallback={null}>
        {hasLoadedTaskModal && (
          <TaskModal
            isOpen={isTaskModalOpen}
            onClose={closeTaskModal}
            editingTask={editingTask}
            isSaving={createTaskMutation.isPending || updateTaskMutation.isPending}
            onCreateTask={handleCreateTask}
            onUpdateTask={handleUpdateTask}
          />
        )}
      </Suspense>

      {/* Shared Task Details Modal (loaded lazily on first open, kept mounted for exit animation) */}
      <Suspense fallback={null}>
        {hasLoadedDetailsModal && (
          <TaskDetailsModal
            taskId={viewingTaskId}
            now={now}
            pendingTaskIds={pendingTaskIds}
            onClose={closeDetailsModal}
            onEditTask={openEditModal}
            onToggleComplete={toggleTask}
            onDeleteTask={openDeleteDialog}
          />
        )}
      </Suspense>

      {/* Shared Delete Task Confirmation Dialog */}
      <DeleteTaskDialog
        task={deletingTask}
        isDeleting={deleteTaskMutation.isPending}
        onClose={closeDeleteDialog}
        onConfirmDelete={handleConfirmDeleteTask}
      />
    </div>
  );
};
