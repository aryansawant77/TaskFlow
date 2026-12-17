import { ConfirmDialog } from '../ui/ConfirmDialog.jsx';

/**
 * Explicit destructive confirmation dialog before deleting a task.
 */
export const DeleteTaskDialog = ({
  task,
  isDeleting = false,
  onClose,
  onConfirmDelete,
}) => {
  return (
    <ConfirmDialog
      isOpen={Boolean(task)}
      onClose={() => {
        if (!isDeleting) onClose?.();
      }}
      onConfirm={() => {
        if (task && !isDeleting) {
          void onConfirmDelete?.(task._id);
        }
      }}
      title="Delete task?"
      description={
        task
          ? `Are you sure you want to delete "${task.title}"? This action cannot be undone.`
          : 'Are you sure you want to delete this task?'
      }
      confirmLabel="Delete Task"
      cancelLabel="Cancel"
      variant="danger"
      isLoading={isDeleting}
    />
  );
};
