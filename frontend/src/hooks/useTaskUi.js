import { useContext } from 'react';
import { TaskUiContext } from '../context/taskUiContext.js';

/**
 * Hook for accessing shared task modal/dialog UI controls.
 */
export const useTaskUi = () => {
  const context = useContext(TaskUiContext);
  if (!context) {
    throw new Error('useTaskUi must be used within a TaskUiProvider.');
  }
  return context;
};
