import { useCallback, useState } from 'react';
import { TaskUiContext } from './taskUiContext.js';
import { useAuth } from '../hooks/useAuth.js';

/**
 * Per-session modal and dialog coordinator (no mock task storage).
 * Remounts automatically whenever authenticated userId or sessionEpoch changes
 * so open task modals or dialogs never carry over across logout/account switches.
 */
const TaskUiSessionStore = ({ children }) => {
  const [isLogoutDialogOpen, setIsLogoutDialogOpen] = useState(false);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [viewingTaskId, setViewingTaskId] = useState(null);
  const [deletingTask, setDeletingTask] = useState(null);

  const openCreateModal = useCallback(() => {
    setEditingTask(null);
    setIsTaskModalOpen(true);
  }, []);

  const openEditModal = useCallback((task) => {
    if (!task) return;
    setEditingTask(task);
    setIsTaskModalOpen(true);
  }, []);

  const closeTaskModal = useCallback(() => {
    setIsTaskModalOpen(false);
    setEditingTask(null);
  }, []);

  const openDetailsModal = useCallback((taskOrId) => {
    const id = typeof taskOrId === 'string' ? taskOrId : taskOrId?._id;
    if (!id) return;
    setViewingTaskId(id);
  }, []);

  const closeDetailsModal = useCallback(() => {
    setViewingTaskId(null);
  }, []);

  const openDeleteDialog = useCallback((task) => {
    if (!task) return;
    setDeletingTask(task);
  }, []);

  const closeDeleteDialog = useCallback(() => {
    setDeletingTask(null);
  }, []);

  const openLogoutDialog = useCallback(() => {
    setIsLogoutDialogOpen(true);
  }, []);

  const closeLogoutDialog = useCallback(() => {
    setIsLogoutDialogOpen(false);
  }, []);

  const value = {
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
    openDetailsModal,
    closeDetailsModal,
    openDeleteDialog,
    closeDeleteDialog,
  };

  return (
    <TaskUiContext.Provider value={value}>{children}</TaskUiContext.Provider>
  );
};

export const TaskUiProvider = ({ children }) => {
  const { user, sessionEpoch } = useAuth();
  const scopeKey = `${user?.id || 'guest'}-${sessionEpoch}`;

  return <TaskUiSessionStore key={scopeKey}>{children}</TaskUiSessionStore>;
};
