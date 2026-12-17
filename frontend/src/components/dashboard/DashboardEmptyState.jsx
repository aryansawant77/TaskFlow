import { Plus } from 'lucide-react';
import { Card } from '../ui/Card.jsx';
import { Button } from '../ui/Button.jsx';

/**
 * First-time zero-task dashboard empty state with minimal checklist SVG artwork.
 */
export const DashboardEmptyState = ({ onAddTask }) => {
  return (
    <Card className="flex flex-col items-center justify-center px-6 py-12 text-center">
      {/* Minimal Original Checklist SVG Illustration */}
      <svg
        viewBox="0 0 120 96"
        fill="none"
        className="mb-5 h-24 w-28"
        aria-hidden="true"
      >
        <rect
          x="16"
          y="10"
          width="88"
          height="76"
          rx="14"
          className="fill-app stroke-border-strong"
          strokeWidth="2"
        />
        <rect x="28" y="24" width="12" height="12" rx="4" className="fill-brand" />
        <path
          d="M31.5 30L33.5 32L37 28"
          stroke="#FFFFFF"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="48" y="27" width="44" height="6" rx="3" className="fill-border-strong" />

        <rect
          x="28"
          y="44"
          width="12"
          height="12"
          rx="4"
          className="fill-card stroke-border-strong"
          strokeWidth="1.5"
        />
        <rect x="48" y="47" width="36" height="6" rx="3" className="fill-border" />

        <rect
          x="28"
          y="64"
          width="12"
          height="12"
          rx="4"
          className="fill-card stroke-border-strong"
          strokeWidth="1.5"
        />
        <rect x="48" y="67" width="28" height="6" rx="3" className="fill-border" />
      </svg>

      <h2 className="tf-section-heading text-primary-text">Ready to get organized?</h2>
      <p className="mt-1.5 max-w-md tf-secondary-text text-secondary-text">
        Create your first task and start planning your day.
      </p>

      <div className="mt-5">
        <Button
          variant="primary"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={onAddTask}
        >
          Create your first task
        </Button>
      </div>
    </Card>
  );
};
