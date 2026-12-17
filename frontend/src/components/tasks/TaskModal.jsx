import { useCallback, useState } from 'react';
import { Modal } from '../ui/Modal.jsx';
import { ConfirmDialog } from '../ui/ConfirmDialog.jsx';
import { TaskForm } from './TaskForm.jsx';

/**
 * Reusable Create / Edit Task modal supporting async backend mutations,
 * unsaved-changes confirmation protection, and error preservation.
 */
export const TaskModal = ({
  isOpen,
  onClose,
  editingTask = null,
  isSaving = false,
  onCreateTask,
  onUpdateTask,
}) => {
  const [isFormDirty, setIsFormDirty] = useState(false);
  const [isDiscardDialogOpen, setIsDiscardDialogOpen] = useState(false);
  const isEditing = Boolean(editingTask);

  const handleRequestClose = useCallback(() => {
    if (isSaving || isDiscardDialogOpen) return;
    if (isFormDirty) {
      setIsDiscardDialogOpen(true);
      return;
    }
    onClose?.();
  }, [isSaving, isDiscardDialogOpen, isFormDirty, onClose]);

  const handleConfirmDiscard = () => {
    setIsDiscardDialogOpen(false);
    setIsFormDirty(false);
    onClose?.();
  };

  const handleSubmit = async (payload) => {
    if (isEditing) {
      await onUpdateTask?.(editingTask._id, payload);
    } else {
      await onCreateTask?.(payload);
    }
    setIsFormDirty(false);
    onClose?.();
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={handleRequestClose}
        title={isEditing ? 'Edit Task' : 'Create New Task'}
        description={
          isEditing
            ? 'Update the task title, details, priority, or deadline.'
            : 'Add a task and set its priority and deadline.'
        }
        size="md"
      >
        <div className="max-h-[calc(100vh-11rem)] overflow-y-auto pr-1">
          <TaskForm
            key={editingTask?._id || 'create-task'}
            initialTask={editingTask}
            isSaving={isSaving}
            onSubmit={handleSubmit}
            onCancel={handleRequestClose}
            onDirtyChange={setIsFormDirty}
          />
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={isDiscardDialogOpen}
        onClose={() => setIsDiscardDialogOpen(false)}
        onConfirm={handleConfirmDiscard}
        title="Discard unsaved changes?"
        description="You have unsaved changes in this task form. Closing now will discard them."
        confirmLabel="Discard"
        cancelLabel="Keep Editing"
        variant="danger"
      />
    </>
  );
};
