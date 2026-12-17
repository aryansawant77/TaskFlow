import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../common/BrandLogo.jsx';
import { Spinner } from '../ui/Spinner.jsx';
import { Button } from '../ui/Button.jsx';
import { Card } from '../ui/Card.jsx';
import { ROUTES } from '../../utils/constants.js';

/**
 * Full-screen session verification loader & connection-error recovery state
 * shown before protected content or auth redirects settle.
 */
export const SessionLoader = ({
  error = null,
  onRetry = null,
}) => {
  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-app p-4 text-primary-text">
        <Card className="w-full max-w-md p-6 text-center sm:p-8">
          <div className="mx-auto mb-4 flex justify-center">
            <BrandLogo size="md" />
          </div>

          <div className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-[12px] bg-danger-bg text-danger">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </div>

          <h1 className="tf-section-heading text-primary-text">
            Connection Interrupted
          </h1>
          <p className="mt-2 tf-secondary-text text-secondary-text">
            {error}
          </p>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            {onRetry && (
              <Button
                variant="primary"
                leftIcon={<RefreshCw className="h-4 w-4" />}
                onClick={onRetry}
              >
                Retry Connection
              </Button>
            )}
            <Link to={ROUTES.LOGIN}>
              <Button variant="outline" fullWidth>
                Go to Sign In
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-screen flex-col items-center justify-center bg-app p-6 text-primary-text"
    >
      <BrandLogo size="lg" />
      <div className="mt-6 flex items-center gap-3">
        <Spinner size="md" label="Verifying your session" />
        <span className="tf-secondary-text font-medium text-secondary-text">
          Verifying your workspace session...
        </span>
      </div>
    </div>
  );
};
