import { useEffect, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Calendar, Clock } from 'lucide-react';
import { Input } from '../ui/Input.jsx';
import { Textarea } from '../ui/Textarea.jsx';
import { Button } from '../ui/Button.jsx';
import { PrioritySelector } from './PrioritySelector.jsx';
import {
  buildTaskApiPayload,
  buildTaskUpdatePayload,
  taskFormSchema,
} from '../../validators/taskSchemas.js';
import { normalizeApiError } from '../../services/apiError.js';
import {
  getDateShortcutValue,
  getZonedDateInputValue,
  getZonedTimeInputValue,
} from '../../utils/dateUtils.js';

const getDefaultValues = (task = null) => {
  if (task) {
    return {
      title: task.title || '',
      description: task.description || '',
      priority: task.priority || 'medium',
      dueDate: getZonedDateInputValue(task.dueDate),
      dueTime: getZonedTimeInputValue(task.dueDate),
    };
  }

  return {
    title: '',
    description: '',
    priority: 'medium',
    dueDate: getDateShortcutValue('today'),
    dueTime: '18:00',
  };
};

const DATE_SHORTCUTS = [
  { key: 'today', label: 'Today' },
  { key: 'tomorrow', label: 'Tomorrow' },
  { key: 'next-week', label: 'Next Week' },
];

const FORM_FIELD_MAP = {
  title: 'title',
  description: 'description',
  priority: 'priority',
  dueDate: 'dueDate',
};

/**
 * Reusable task creation and editing form powered by React Hook Form and Zod.
 * Sends allowlisted create payloads or partial changed-fields-only update payloads,
 * preserves entered values on errors, and maps server validation issues cleanly.
 */
export const TaskForm = ({
  initialTask = null,
  onSubmit,
  onCancel,
  onDirtyChange,
  isSaving = false,
}) => {
  const isEditing = Boolean(initialTask);
  const [serverError, setServerError] = useState('');
  const [prevTaskId, setPrevTaskId] = useState(initialTask?._id || null);

  const currentTaskId = initialTask?._id || null;
  if (currentTaskId !== prevTaskId) {
    setPrevTaskId(currentTaskId);
    setServerError('');
  }

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm({
    resolver: zodResolver(taskFormSchema),
    mode: 'onTouched',
    reValidateMode: 'onChange',
    shouldFocusError: true,
    defaultValues: getDefaultValues(initialTask),
  });

  useEffect(() => {
    reset(getDefaultValues(initialTask));
  }, [initialTask, reset]);

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  const titleValue = useWatch({ control, name: 'title', defaultValue: '' });
  const descriptionValue = useWatch({
    control,
    name: 'description',
    defaultValue: '',
  });
  const selectedDueDate = useWatch({ control, name: 'dueDate', defaultValue: '' });

  const busy = isSubmitting || isSaving;

  const handleShortcutClick = (shortcutKey) => {
    if (busy) return;
    const nextDate = getDateShortcutValue(shortcutKey);
    setValue('dueDate', nextDate, {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate: true,
    });
  };

  const handleValidSubmit = async (values) => {
    if (busy) return;
    setServerError('');

    let payload;
    if (isEditing) {
      const updateResult = buildTaskUpdatePayload(values, initialTask);
      if (!updateResult.hasChanges) {
        setServerError('No changes detected to save.');
        return;
      }
      payload = updateResult.payload;
    } else {
      payload = buildTaskApiPayload(values);
    }

    try {
      await onSubmit?.(payload);
      if (!isEditing) {
        reset(getDefaultValues(null));
      }
    } catch (error) {
      const normalized = normalizeApiError(error);
      if (normalized.fieldErrors) {
        for (const [field, message] of Object.entries(normalized.fieldErrors)) {
          const targetField = FORM_FIELD_MAP[field];
          if (targetField) {
            setError(targetField, { type: 'server', message });
          }
        }
      }
      setServerError(
        normalized.message || 'Unable to save task. Please try again.'
      );
    }
  };

  return (
    <form
      noValidate
      onSubmit={handleSubmit(handleValidSubmit)}
      onChange={() => {
        if (serverError) setServerError('');
      }}
      className="space-y-4"
    >
      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[10px] border border-danger/30 bg-danger-bg px-3.5 py-2.5 tf-small-label text-danger"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{serverError}</span>
        </div>
      )}

      {/* Task Title */}
      <div>
        <Input
          type="text"
          label="Task Title"
          placeholder="What needs to be done?"
          required
          maxLength={150}
          disabled={busy}
          error={errors.title?.message}
          {...register('title')}
        />
        <div className="mt-1 flex justify-end">
          <span className="text-[11px] text-muted-text tabular-nums">
            {titleValue.length}/150
          </span>
        </div>
      </div>

      {/* Description */}
      <div>
        <Textarea
          label="Description"
          placeholder="Add more details about this task..."
          rows={3}
          maxLength={2000}
          disabled={busy}
          error={errors.description?.message}
          {...register('description')}
        />
        <div className="mt-1 flex justify-end">
          <span className="text-[11px] text-muted-text tabular-nums">
            {descriptionValue.length}/2000
          </span>
        </div>
      </div>

      {/* Priority Selector */}
      <Controller
        control={control}
        name="priority"
        render={({ field }) => (
          <PrioritySelector
            value={field.value}
            onChange={field.onChange}
            error={errors.priority?.message}
          />
        )}
      />

      {/* Due Date & Due Time */}
      <div className="space-y-2.5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input
            type="date"
            label="Due Date"
            required
            disabled={busy}
            leftIcon={<Calendar className="h-4 w-4" />}
            error={errors.dueDate?.message}
            {...register('dueDate')}
          />

          <Input
            type="time"
            label="Due Time (IST)"
            required
            disabled={busy}
            leftIcon={<Clock className="h-4 w-4" />}
            error={errors.dueTime?.message}
            {...register('dueTime')}
          />
        </div>

        {/* Date Shortcuts preserving chosen time */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="tf-small-label text-muted-text">Quick date:</span>
          {DATE_SHORTCUTS.map((shortcut) => {
            const shortcutValue = getDateShortcutValue(shortcut.key);
            const isActive = selectedDueDate === shortcutValue;
            return (
              <button
                key={shortcut.key}
                type="button"
                disabled={busy}
                onClick={() => handleShortcutClick(shortcut.key)}
                className={
                  isActive
                    ? 'rounded-full border border-brand-subtle bg-brand-light px-2.5 py-1 text-xs font-medium text-brand cursor-pointer disabled:opacity-60'
                    : 'rounded-full border border-border bg-app px-2.5 py-1 text-xs font-medium text-secondary-text transition-colors hover:bg-hover hover:text-primary-text cursor-pointer disabled:opacity-60'
                }
              >
                {shortcut.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Modal Footer */}
      <div className="flex flex-col-reverse gap-2.5 border-t border-border pt-4 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={busy}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          variant="primary"
          isLoading={busy}
          disabled={busy || (isEditing && !isDirty)}
        >
          {isEditing ? 'Save Changes' : 'Create Task'}
        </Button>
      </div>
    </form>
  );
};
