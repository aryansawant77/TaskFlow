/**
 * User-specific TanStack Query key factory for profile isolation across accounts.
 */
export const profileQueryKeys = {
  all: ['profile'],
  detail: (userId) => ['profile', userId],
};
