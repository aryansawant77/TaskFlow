import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getProfile } from '../services/profileService.js';
import { useAuth } from './useAuth.js';
import { profileQueryKeys } from '../utils/profileQueryKeys.js';

/**
 * Fetches the authenticated user's profile from GET /api/users/profile,
 * scoped strictly by userId and synchronized cleanly with AuthContext.
 */
export const useProfile = ({ enabled = true } = {}) => {
  const { user: authUser, isAuthenticated, isInitializing, syncUser } = useAuth();
  const userId = authUser?.id || null;

  const query = useQuery({
    queryKey: profileQueryKeys.detail(userId),
    queryFn: ({ signal }) => getProfile({ signal }),
    enabled: Boolean(!isInitializing && isAuthenticated && userId && enabled),
  });

  const fetchedUser = query.data?.user || null;

  useEffect(() => {
    if (!fetchedUser || !authUser || fetchedUser.id !== authUser.id) {
      return;
    }

    const hasDiff =
      fetchedUser.name !== authUser.name ||
      fetchedUser.email !== authUser.email ||
      fetchedUser.updatedAt !== authUser.updatedAt ||
      fetchedUser.createdAt !== authUser.createdAt;

    if (hasDiff) {
      syncUser(fetchedUser);
    }
  }, [fetchedUser, authUser, syncUser]);

  return query;
};
