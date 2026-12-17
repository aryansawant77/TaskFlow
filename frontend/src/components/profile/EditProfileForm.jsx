import { useEffect, useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Mail, UserRound } from 'lucide-react';
import { Input } from '../ui/Input.jsx';
import { Button } from '../ui/Button.jsx';
import { PasswordField } from '../auth/PasswordField.jsx';
import {
  buildProfileUpdatePayload,
  createUpdateProfileSchema,
} from '../../validators/profileSchemas.js';
import { normalizeApiError } from '../../services/apiError.js';

const normalizeEmail = (value) =>
  typeof value === 'string' ? value.trim().toLowerCase() : '';

/**
 * Reusable profile editing form aligned with PATCH /api/users/profile.
 * Conditionally reveals Current Password only when the normalized email changes.
 */
export const EditProfileForm = ({
  user,
  onSave,
  onCancel,
  isSaving = false,
}) => {
  const [serverError, setServerError] = useState('');

  const schema = useMemo(
    () => createUpdateProfileSchema(user?.email || ''),
    [user?.email]
  );

  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: user?.name || '',
      email: user?.email || '',
      currentPassword: '',
    },
    mode: 'onSubmit',
  });

  useEffect(() => {
    reset({
      name: user?.name || '',
      email: user?.email || '',
      currentPassword: '',
    });
  }, [user?.name, user?.email, reset]);

  const watchedName = useWatch({ control, name: 'name' });
  const watchedEmail = useWatch({ control, name: 'email' });

  const normalizedOriginalEmail = normalizeEmail(user?.email);
  const normalizedCurrentEmail = normalizeEmail(watchedEmail);
  const isEmailChanged =
    normalizedCurrentEmail.length > 0 &&
    normalizedCurrentEmail !== normalizedOriginalEmail;

  const isNameChanged =
    typeof watchedName === 'string' &&
    watchedName.trim() !== (user?.name || '').trim();

  const hasChanges = isNameChanged || isEmailChanged;

  useEffect(() => {
    if (!isEmailChanged) {
      setValue('currentPassword', '', {
        shouldDirty: false,
        shouldValidate: false,
      });
    }
  }, [isEmailChanged, setValue]);

  const busy = isSubmitting || isSaving;

  const handleCancelClick = () => {
    if (busy) return;
    setServerError('');
    reset({
      name: user?.name || '',
      email: user?.email || '',
      currentPassword: '',
    });
    onCancel?.();
  };

  const handleFormSubmit = async (values) => {
    if (busy) return;
    setServerError('');

    const { payload, hasChanges: payloadHasChanges } = buildProfileUpdatePayload(
      values,
      user
    );

    if (!payloadHasChanges) {
      setServerError('No changes detected to save.');
      return;
    }

    try {
      await onSave?.(payload);
      reset({
        name: payload.name ?? user?.name ?? '',
        email: payload.email ?? user?.email ?? '',
        currentPassword: '',
      });
    } catch (error) {
      const normalized = normalizeApiError(error);

      if (normalized.status === 400) {
        const msg = normalized.message || 'Current password is incorrect.';
        setError('currentPassword', { type: 'server', message: msg });
        setValue('currentPassword', '', { shouldValidate: false });
        setServerError(msg);
        return;
      }

      if (normalized.status === 409) {
        const msg = 'Email already registered.';
        setError('email', { type: 'server', message: msg });
        setServerError(msg);
        return;
      }

      if (normalized.status === 429) {
        setServerError('Too many attempts. Please try again later.');
        return;
      }

      if (normalized.status === 422 && normalized.fieldErrors) {
        for (const [field, message] of Object.entries(normalized.fieldErrors)) {
          if (field === 'name' || field === 'email' || field === 'currentPassword') {
            setError(field, { type: 'server', message });
          }
        }
      }

      setServerError(
        normalized.message || 'Unable to update your profile. Please try again.'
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

      <Input
        label="Full Name"
        type="text"
        required
        placeholder="Enter your full name"
        autoComplete="name"
        maxLength={100}
        leftIcon={<UserRound className="h-4 w-4" />}
        error={errors.name?.message}
        disabled={busy}
        {...register('name')}
      />

      <Input
        label="Email Address"
        type="email"
        required
        placeholder="Enter your email address"
        autoComplete="email"
        maxLength={254}
        leftIcon={<Mail className="h-4 w-4" />}
        error={errors.email?.message}
        disabled={busy}
        {...register('email')}
      />

      {isEmailChanged && (
        <div className="rounded-[12px] border border-border bg-app/70 p-4">
          <PasswordField
            label="Current Password"
            placeholder="Enter your current password"
            autoComplete="current-password"
            maxLength={128}
            helpText="Enter your current password to confirm this email change."
            error={errors.currentPassword?.message}
            disabled={busy}
            {...register('currentPassword')}
          />
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
        <Button
          type="button"
          variant="outline"
          onClick={handleCancelClick}
          disabled={busy}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          variant="primary"
          disabled={!hasChanges || busy}
          isLoading={busy}
        >
          Save Changes
        </Button>
      </div>
    </form>
  );
};
