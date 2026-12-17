import { useCallback, useEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  completeTask,
  createTask,
  deleteTask,
  reopenTask,
  updateTask,
} from '../services/taskService.js';
import { normalizeApiError } from '../services/apiError.js';
import { useAuth } from './useAuth.js';
import { taskQueryKeys } from '../utils/taskQueryKeys.js';

/**
 * Captures the active session identity at mutation invocation time so delayed
 * responses cannot mutate or toast for a subsequent logged-in account.
 */
const useSessionGuard = () => {
  const { user, sessionEpoch } = useAuth();
  const snapshotRef = useRef({
    userId: user?.id || null,
    sessionEpoch,
  });

  useEffect(() => {
    snapshotRef.current = {
      userId: user?.id || null,
      sessionEpoch,
    };
  }, [user?.id, sessionEpoch]);

  const captureSession = useCallback(() => ({ ...snapshotRef.current }), []);

  const isSameSession = useCallback(
    (captured) =>
      Boolean(captured?.userId) &&
      snapshotRef.current.userId === captured.userId &&
      snapshotRef.current.sessionEpoch === captured.sessionEpoch,
    []
  );

  return { captureSession, isSameSession };
};

export const useCreateTask = () => {
  const queryClient = useQueryClient();
  const { captureSession, isSameSession } = useSessionGuard();

  return useMutation({
    mutationFn: async (payload) => {
      const session = captureSession();
      const result = await createTask(payload);
      return { result, session };
    },
    onSuccess: ({ result, session }) => {
      if (!isSameSession(session)) return;
      const { userId } = session;
      if (result?.task?._id) {
        queryClient.setQueryData(
          taskQueryKeys.detail(userId, result.task._id),
          { task: result.task, message: result.message }
        );
      }
      void queryClient.invalidateQueries({ queryKey: taskQueryKeys.lists(userId) });
      void queryClient.invalidateQueries({ queryKey: taskQueryKeys.stats(userId) });
      toast.success('Task created successfully.');
    },
    onError: (error) => {
      const normalized = normalizeApiError(error);
      if (normalized.isAuthError || normalized.isCancelled) return;
      // Inline form alerts display 4xx/validation errors inside TaskModal without duplicate toasts
    },
  });
};

export const useUpdateTask = () => {
  const queryClient = useQueryClient();
  const { captureSession, isSameSession } = useSessionGuard();

  return useMutation({
    mutationFn: async ({ taskId, payload }) => {
      const session = captureSession();
      const result = await updateTask(taskId, payload);
      return { taskId, result, session };
    },
    onSuccess: ({ taskId, result, session }) => {
      if (!isSameSession(session)) return;
      const { userId } = session;
      if (result?.task) {
        queryClient.setQueryData(taskQueryKeys.detail(userId, taskId), {
          task: result.task,
          message: result.message,
        });
      }
      void queryClient.invalidateQueries({ queryKey: taskQueryKeys.lists(userId) });
      void queryClient.invalidateQueries({ queryKey: taskQueryKeys.stats(userId) });
      toast.success('Task updated successfully.');
    },
    onError: (error) => {
      const normalized = normalizeApiError(error);
      if (normalized.isAuthError || normalized.isCancelled) return;
      // Inline form alerts display 4xx/validation errors inside TaskModal without duplicate toasts
    },
  });
};

export const useCompleteTask = () => {
  const queryClient = useQueryClient();
  const { captureSession, isSameSession } = useSessionGuard();

  return useMutation({
    mutationFn: async (taskId) => {
      const session = captureSession();
      const result = await completeTask(taskId);
      return { taskId, result, session };
    },
    onSuccess: ({ taskId, result, session }) => {
      if (!isSameSession(session)) return;
      const { userId } = session;
      if (result?.task) {
        queryClient.setQueryData(taskQueryKeys.detail(userId, taskId), {
          task: result.task,
          message: result.message,
        });
      }
      void queryClient.invalidateQueries({ queryKey: taskQueryKeys.lists(userId) });
      void queryClient.invalidateQueries({ queryKey: taskQueryKeys.stats(userId) });
      toast.success('Task marked as completed.');
    },
    onError: (error) => {
      const normalized = normalizeApiError(error);
      if (normalized.isAuthError || normalized.isCancelled) return;
      toast.error(normalized.message || 'Unable to complete task.');
    },
  });
};

export const useReopenTask = () => {
  const queryClient = useQueryClient();
  const { captureSession, isSameSession } = useSessionGuard();

  return useMutation({
    mutationFn: async (taskId) => {
      const session = captureSession();
      const result = await reopenTask(taskId);
      return { taskId, result, session };
    },
    onSuccess: ({ taskId, result, session }) => {
      if (!isSameSession(session)) return;
      const { userId } = session;
      if (result?.task) {
        queryClient.setQueryData(taskQueryKeys.detail(userId, taskId), {
          task: result.task,
          message: result.message,
        });
      }
      void queryClient.invalidateQueries({ queryKey: taskQueryKeys.lists(userId) });
      void queryClient.invalidateQueries({ queryKey: taskQueryKeys.stats(userId) });
      toast.success('Task reopened successfully.');
    },
    onError: (error) => {
      const normalized = normalizeApiError(error);
      if (normalized.isAuthError || normalized.isCancelled) return;
      toast.error(normalized.message || 'Unable to reopen task.');
    },
  });
};

export const useDeleteTask = () => {
  const queryClient = useQueryClient();
  const { captureSession, isSameSession } = useSessionGuard();

  return useMutation({
    mutationFn: async (taskId) => {
      const session = captureSession();
      const result = await deleteTask(taskId);
      return { taskId, result, session };
    },
    onSuccess: ({ taskId, session }) => {
      if (!isSameSession(session)) return;
      const { userId } = session;
      queryClient.removeQueries({
        queryKey: taskQueryKeys.detail(userId, taskId),
      });
      void queryClient.invalidateQueries({ queryKey: taskQueryKeys.lists(userId) });
      void queryClient.invalidateQueries({ queryKey: taskQueryKeys.stats(userId) });
      toast.success('Task deleted successfully.');
    },
    onError: (error) => {
      const normalized = normalizeApiError(error);
      if (normalized.isAuthError || normalized.isCancelled) return;
      toast.error(normalized.message || 'Unable to delete task.');
    },
  });
};

/**
 * Coordinates complete / reopen toggles with per-taskId in-flight locking so
 * rapid repeated clicks cannot issue overlapping requests for the same task.
 */
export const useToggleTaskCompletion = () => {
  const completeMutation = useCompleteTask();
  const reopenMutation = useReopenTask();
  const pendingIdsRef = useRef(new Set());
  const [pendingTaskIds, setPendingTaskIds] = useState([]);

  const syncPendingState = () => {
    setPendingTaskIds(Array.from(pendingIdsRef.current));
  };

  const toggleTask = useCallback(
    async (task) => {
      const taskId = task?._id;
      if (!taskId || pendingIdsRef.current.has(taskId)) {
        return null;
      }

      pendingIdsRef.current.add(taskId);
      syncPendingState();

      try {
        if (task.isCompleted) {
          return await reopenMutation.mutateAsync(taskId);
        }
        return await completeMutation.mutateAsync(taskId);
      } finally {
        pendingIdsRef.current.delete(taskId);
        syncPendingState();
      }
    },
    [completeMutation, reopenMutation]
  );

  return {
    toggleTask,
    pendingTaskIds,
    isToggling: completeMutation.isPending || reopenMutation.isPending,
  };
};
