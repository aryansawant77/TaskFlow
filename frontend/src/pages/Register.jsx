import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { AlertCircle, ArrowRight, Mail, UserRound } from 'lucide-react';
import { AuthHeader } from '../components/auth/AuthHeader.jsx';
import { PasswordField } from '../components/auth/PasswordField.jsx';
import { PasswordStrength } from '../components/auth/PasswordStrength.jsx';
import { Input } from '../components/ui/Input.jsx';
import { Button } from '../components/ui/Button.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { registerSchema } from '../validators/authSchemas.js';
import { normalizeApiError } from '../services/apiError.js';
import { ROUTES } from '../utils/constants.js';

export const Register = () => {
  const navigate = useNavigate();
  const { register: registerAccount, isRegistering } = useAuth();
  const [serverError, setServerError] = useState('');

  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    mode: 'onTouched',
    reValidateMode: 'onChange',
    shouldFocusError: true,
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  const passwordValue = useWatch({
    control,
    name: 'password',
    defaultValue: '',
  });

  const busy = isSubmitting || isRegistering;

  const onSubmit = async (data) => {
    if (busy) return;
    setServerError('');

    try {
      const normalizedEmail = data.email.trim().toLowerCase();
      await registerAccount(data);

      reset({
        name: '',
        email: '',
        password: '',
        confirmPassword: '',
      });

      toast.success('Account created successfully. Please sign in.');
      navigate(ROUTES.LOGIN, {
        replace: true,
        state: { registeredEmail: normalizedEmail },
      });
    } catch (error) {
      const normalized = normalizeApiError(error);

      if (normalized.status === 409) {
        const duplicateMessage =
          normalized.message || 'An account with this email already exists.';
        setError('email', { type: 'server', message: duplicateMessage });
        setServerError(duplicateMessage);
        return;
      }

      if (normalized.status === 422 && normalized.fieldErrors) {
        for (const [field, message] of Object.entries(normalized.fieldErrors)) {
          if (
            field === 'name' ||
            field === 'email' ||
            field === 'password' ||
            field === 'confirmPassword'
          ) {
            setError(field, { type: 'server', message });
          }
        }
      }

      setServerError(
        normalized.message || 'Unable to create your account. Please try again.'
      );
    }
  };

  return (
    <div>
      <AuthHeader
        title="Create your account"
        subtitle="Start organizing your tasks with TaskFlow."
      />

      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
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

        <Input
          type="text"
          label="Full Name"
          placeholder="Enter your full name"
          autoComplete="name"
          required
          disabled={busy}
          leftIcon={<UserRound className="h-4 w-4" />}
          error={errors.name?.message}
          {...register('name')}
        />

        <Input
          type="email"
          label="Email Address"
          placeholder="Enter your email address"
          autoComplete="email"
          required
          disabled={busy}
          leftIcon={<Mail className="h-4 w-4" />}
          error={errors.email?.message}
          {...register('email')}
        />

        <div>
          <PasswordField
            label="Password"
            placeholder="Create a password"
            autoComplete="new-password"
            required
            disabled={busy}
            error={errors.password?.message}
            {...register('password')}
          />
          <PasswordStrength password={passwordValue} />
        </div>

        <PasswordField
          label="Confirm Password"
          placeholder="Confirm your password"
          autoComplete="new-password"
          required
          disabled={busy}
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />

        <div className="pt-1">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            isLoading={busy}
            disabled={busy}
            rightIcon={<ArrowRight className="h-4 w-4" />}
          >
            Create Account
          </Button>
        </div>
      </form>

      <p className="mt-6 text-center tf-secondary-text text-secondary-text">
        Already have an account?{' '}
        <Link
          to={ROUTES.LOGIN}
          className="font-semibold text-brand transition-colors hover:text-brand-hover hover:underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
};
