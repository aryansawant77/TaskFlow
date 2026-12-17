import { useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ShieldAlert } from 'lucide-react';
import { Button } from '../ui/Button.jsx';
import { PasswordField } from '../auth/PasswordField.jsx';
import { PasswordStrength } from '../auth/PasswordStrength.jsx';
import {
  buildChangePasswordPayload,
  changePasswordSchema,
} from '../../validators/profileSchemas.js';
import { normalizeApiError } from '../../services/apiError.js';

const EMPTY_VALUES = {
  currentPassword: '',
  newPassword: '',
  confirmNewPassword: '',
};

/**
 * Reusable Change Password form matching backend PATCH /api/users/change-password
 * rules (15-128 chars, never trimmed, transient password cleanup on cancel/close/submit).
 */
export const ChangePasswordForm = ({
  onSubmitPassword,
  onCancel,
  isSubmittingExternal = false,
}) => {
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    control,
    reset,
    setError,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: EMPTY_VALUES,
    mode: 'onSubmit',
  });

  const watchedNewPassword = useWatch({
    control,
    name: 'newPassword',
  });

  useEffect(() => {
    return () => {
      reset(EMPTY_VALUES);
    };
  }, [reset]);

  const busy = isSubmitting || isSubmittingExternal;

  const handleCancelClick = () => {
    if (busy) return;
    setServerError('');
    reset(EMPTY_VALUES);
    onCancel?.();
  };

  const handleFormSubmit = async (values) => {
    if (busy) return;
    setServerError('');

    const payload = buildChangePasswordPayload(values);
    try {
      await onSubmitPassword?.(payload);
      reset(EMPTY_VALUES);
      onCancel?.();
    } catch (error) {
      const normalized = normalizeApiError(error);

      if (normalized.status === 400) {
        const msg = normalized.message || 'Current password is incorrect.';
        setError('currentPassword', { type: 'server', message: msg });
        setValue('currentPassword', '', { shouldValidate: false });
        setServerError(msg);
        return;
      }

      if (normalized.status === 429) {
        setServerError('Too many attempts. Please try again later.');
        return;
      }

      if (normalized.status === 422 && normalized.fieldErrors) {
        for (const [field, message] of Object.entries(normalized.fieldErrors)) {
          if (
            field === 'currentPassword' ||
            field === 'newPassword' ||
            field === 'confirmNewPassword'
          ) {
            setError(field, { type: 'server', message });
          }
        }
      }

      setServerError(
        normalized.message || 'Unable to update your password. Please try again.'
      );
    }
  };

  return (
    <form
      onSubmit={handleSubmit(handleFormSubmit)}
      onChange={() => {
        if (serverError) setServerError('');
      }}
      noValidate
      className="space-y-4"
    >
      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[10px] border border-danger/30 bg-danger-bg px-3.5 py-2.5 tf-secondary-text text-danger"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{serverError}</span>
        </div>
      )}

      <PasswordField
        label="Current Password"
        placeholder="Enter your current password"
        autoComplete="current-password"
        maxLength={128}
        error={errors.currentPassword?.message}
        disabled={busy}
        {...register('currentPassword')}
      />

      <div>
        <PasswordField
          label="New Password"
          placeholder="Minimum 15 characters"
          autoComplete="new-password"
          maxLength={128}
          helpText="Use at least 15 characters."
          error={errors.newPassword?.message}
          disabled={busy}
          {...register('newPassword')}
        />
        <PasswordStrength password={watchedNewPassword || ''} />
      </div>

      <PasswordField
        label="Confirm New Password"
        placeholder="Re-enter your new password"
        autoComplete="new-password"
        maxLength={128}
        error={errors.confirmNewPassword?.message}
        disabled={busy}
        {...register('confirmNewPassword')}
      />

      <div className="flex items-start gap-2.5 rounded-[12px] border border-warning/25 bg-warning-bg px-3.5 py-2.5 tf-secondary-text text-primary-text">
        <ShieldAlert
          className="mt-0.5 h-4 w-4 shrink-0 text-warning"
          aria-hidden="true"
        />
        <span>
          Changing your password will sign you out of all active sessions.
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
        <Button
          type="button"
          variant="outline"
          onClick={handleCancelClick}
          disabled={busy}
        >
          Cancel
        </Button>
        <Button type="submit" variant="primary" isLoading={busy} disabled={busy}>
          Update Password
        </Button>
      </div>
    </form>
  );
};
