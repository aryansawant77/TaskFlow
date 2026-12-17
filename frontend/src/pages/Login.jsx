import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { AlertCircle, ArrowRight, Mail } from 'lucide-react';
import { AuthHeader } from '../components/auth/AuthHeader.jsx';
import { PasswordField } from '../components/auth/PasswordField.jsx';
import { Input } from '../components/ui/Input.jsx';
import { Button } from '../components/ui/Button.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { loginSchema } from '../validators/authSchemas.js';
import { normalizeApiError } from '../services/apiError.js';
import { ROUTES } from '../utils/constants.js';
import { sanitizeReturnPath } from '../utils/authUtils.js';

export const Login = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { login, isLoggingIn } = useAuth();
  const [serverError, setServerError] = useState('');

  const prefilledEmail =
    typeof location.state?.registeredEmail === 'string'
      ? location.state.registeredEmail
      : '';

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    mode: 'onTouched',
    reValidateMode: 'onChange',
    shouldFocusError: true,
    defaultValues: {
      email: prefilledEmail,
      password: '',
    },
  });

  const busy = isSubmitting || isLoggingIn;

  const onSubmit = async (data) => {
    if (busy) return;
    setServerError('');

    try {
      const result = await login(data);
      if (!result?.user) return;

      toast.success('Welcome back!');
      const destination = sanitizeReturnPath(location.state?.from, ROUTES.DASHBOARD);
      navigate(destination, { replace: true });
    } catch (error) {
      const normalized = normalizeApiError(error);

      if (normalized.status === 401) {
        setServerError('Invalid email or password.');
        return;
      }

      if (normalized.status === 429) {
        setServerError('Too many login attempts. Please try again later.');
        return;
      }

      if (normalized.status === 422 && normalized.fieldErrors) {
        for (const [field, message] of Object.entries(normalized.fieldErrors)) {
          if (field === 'email' || field === 'password') {
            setError(field, { type: 'server', message });
          }
        }
      }

      setServerError(
        normalized.message || 'Unable to sign in. Please check your connection and try again.'
      );
    }
  };

  return (
    <div>
      <AuthHeader
        title="Welcome back"
        subtitle="Sign in to continue to your workspace."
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

        <PasswordField
          label="Password"
          placeholder="Enter your password"
          autoComplete="current-password"
          required
          disabled={busy}
          error={errors.password?.message}
          {...register('password')}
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
            Sign In
          </Button>
        </div>
      </form>

      <p className="mt-6 text-center tf-secondary-text text-secondary-text">
        Don&apos;t have an account?{' '}
        <Link
          to={ROUTES.REGISTER}
          className="font-semibold text-brand transition-colors hover:text-brand-hover hover:underline"
        >
          Create account
        </Link>
      </p>
    </div>
  );
};
