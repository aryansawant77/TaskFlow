import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { Card } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/Button.jsx';
import { ROUTES } from '../utils/constants.js';

export const NotFound = () => {
  return (
    <div className="flex min-h-screen items-center justify-center bg-app p-4 text-primary-text">
      <Card className="w-full max-w-md p-6 text-center sm:p-8">
        <div className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-[12px] bg-brand-light text-brand">
          <Compass className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="tf-page-title text-primary-text">404</h1>
        <p className="mt-1 tf-card-heading text-primary-text">Page not found</p>
        <p className="mt-2 tf-secondary-text text-secondary-text">
          The page you are looking for doesn&apos;t exist or has been moved.
        </p>
        <div className="mt-6 flex justify-center">
          <Link to={ROUTES.DASHBOARD}>
            <Button variant="primary" leftIcon={<ArrowLeft className="h-4 w-4" />}>
              Back to Dashboard
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
};
