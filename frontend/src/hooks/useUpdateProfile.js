import { useCallback, useEffect, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { updateProfile } from '../services/profileService.js';
import { normalizeApiError } from '../services/apiError.js';
import { useAuth } from './useAuth.js';
import { profileQueryKeys } from '../utils/profileQueryKeys.js';

/**
 * Updates the authenticated user's name and/or email via PATCH /api/users/profile,
 * keeping AuthContext, Navbar, ProfileDropdown, Dashboard greeting, and profile cache synced.
 */
export const useUpdateProfile = () => {
  const queryClient = useQueryClient();
  const { user, sessionEpoch, syncUser } = useAuth();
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
      const result = await updateProfile(payload);
      return { result, session };
    },
    onSuccess: ({ result, session }) => {
      if (!isSameSession(session)) return;
      const updatedUser = result?.user;
      if (updatedUser) {
        syncUser(updatedUser);
        queryClient.setQueryData(profileQueryKeys.detail(session.userId), {
          user: updatedUser,
          message: result.message,
        });
      }
      toast.success('Profile updated successfully.');
    },
    onError: (error) => {
      const normalized = normalizeApiError(error);
      if (normalized.isAuthError || normalized.isCancelled) return;
      // Inline form alerts display recoverable field/password/rate-limit errors cleanly
    },
  });

  const { mutateAsync, reset } = mutation;

  const submitProfileUpdate = useCallback(
    async (payload) => {
      try {
        return await mutateAsync(payload);
      } finally {
        // Ensure transient currentPassword during email updates is never retained
        reset();
      }
    },
    [mutateAsync, reset]
  );

  return {
    ...mutation,
    submitProfileUpdate,
    resetTransientState: reset,
  };
};
