import { useContext } from 'react';
import { ThemeContext } from '../context/themeContext.js';

/**
 * Accesses the current TaskFlow theme ("light" | "dark") and toggle helpers.
 */
export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
