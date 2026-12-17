import { useCallback, useEffect, useRef } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { changePassword } from '../services/profileService.js';
import { normalizeApiError } from '../services/apiError.js';
import { useAuth } from './useAuth.js';
import { ROUTES } from '../utils/constants.js';

/**
 * Handles PATCH /api/users/change-password, clears transient password variables,
 * and performs full client session cleanup + /login redirect without redundant logout calls
 * (backend already increments tokenVersion and clears auth/CSRF cookies).
 */
export const useChangePassword = () => {
  const navigate = useNavigate();
  const { user, sessionEpoch, completePasswordChangeLogout } = useAuth();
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

  const mutation = useMutation({
    mutationFn: async (payload) => {
      const session = captureSession();
      const result = await changePassword(payload);
      return { result, session };
    },
    onSuccess: async ({ session }) => {
      if (!isSameSession(session)) return;
      await completePasswordChangeLogout();
      toast.success(
        'Password changed successfully. Please sign in with your new password.'
      );
      navigate(ROUTES.LOGIN, { replace: true });
    },
    onError: (error) => {
      const normalized = normalizeApiError(error);
      if (normalized.isAuthError || normalized.isCancelled) return;
      // Inline form alerts display password validation / incorrect-password / rate-limit errors
    },
  });

  const { mutateAsync, reset } = mutation;

  const submitPasswordChange = useCallback(
    async (payload) => {
      try {
        return await mutateAsync(payload);
      } finally {
        // Never retain submitted passwords inside React Query mutation variables
        reset();
      }
    },
    [mutateAsync, reset]
  );

  return {
    ...mutation,
    submitPasswordChange,
    resetTransientState: reset,
  };
};
