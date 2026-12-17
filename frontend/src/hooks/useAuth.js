import { useContext } from 'react';
import { AuthContext } from '../context/authContext.js';

/**
 * Hook providing authoritative authentication state and actions from AuthProvider.
 */
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return context;
};
