import { useState } from 'react';
import { Pencil, UserRound } from 'lucide-react';
import { Button } from '../ui/Button.jsx';
import { EditProfileForm } from './EditProfileForm.jsx';
import { formatMemberSince, formatTaskDateTime } from '../../utils/dateUtils.js';

/**
 * Personal Information card displaying verified backend account fields
 * and inline profile editing synced with MongoDB.
 */
export const PersonalInformation = ({
  user,
  onSaveProfile,
  isSaving = false,
}) => {
  const [isEditing, setIsEditing] = useState(false);

  const handleSave = async (payload) => {
    await onSaveProfile?.(payload);
    setIsEditing(false);
  };

  return (
    <section
      aria-labelledby="personal-info-heading"
      className="rounded-[16px] border border-border bg-card p-6 shadow-[var(--shadow-sm)]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-brand-light text-brand">
            <UserRound className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="personal-info-heading"
              className="tf-card-heading text-primary-text"
            >
              Personal Information
            </h2>
            <p className="mt-0.5 tf-secondary-text text-secondary-text">
              View and update your account name and registered email address.
            </p>
          </div>
        </div>

        {!isEditing && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            leftIcon={<Pencil className="h-3.5 w-3.5" />}
            onClick={() => setIsEditing(true)}
          >
            Edit Profile
          </Button>
        )}
      </div>

      <div className="mt-5">
        {isEditing ? (
          <EditProfileForm
            user={user}
            onSave={handleSave}
            onCancel={() => setIsEditing(false)}
            isSaving={isSaving}
          />
        ) : (
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-[12px] border border-border bg-app/60 px-4 py-3">
              <dt className="tf-small-label font-medium text-muted-text">Full Name</dt>
              <dd className="mt-1 text-sm font-medium text-primary-text break-words">
                {user?.name || '—'}
              </dd>
            </div>

            <div className="rounded-[12px] border border-border bg-app/60 px-4 py-3">
              <dt className="tf-small-label font-medium text-muted-text">
                Email Address
              </dt>
              <dd className="mt-1 text-sm font-medium text-primary-text break-all">
                {user?.email || '—'}
              </dd>
            </div>

            <div className="rounded-[12px] border border-border bg-app/60 px-4 py-3">
              <dt className="tf-small-label font-medium text-muted-text">Account</dt>
              <dd className="mt-1 text-sm font-medium text-primary-text">
                {formatMemberSince(user?.createdAt)}
              </dd>
            </div>

            <div className="rounded-[12px] border border-border bg-app/60 px-4 py-3">
              <dt className="tf-small-label font-medium text-muted-text">
                Last Updated
              </dt>
              <dd className="mt-1 text-sm font-medium text-primary-text">
                {user?.updatedAt
                  ? formatTaskDateTime(user.updatedAt, 'd MMM yyyy, h:mm a')
                  : '—'}
              </dd>
            </div>
          </dl>
        )}
      </div>
    </section>
  );
};
