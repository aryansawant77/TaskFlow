import { Calendar } from 'lucide-react';
import { Avatar } from '../ui/Avatar.jsx';
import { ProfileStatistics } from './ProfileStatistics.jsx';
import { formatMemberSince } from '../../utils/dateUtils.js';

/**
 * Left-column summary card showing dynamic initials avatar, user identity,
 * account creation date, and synchronized task statistics.
 */
export const ProfileSummary = ({
  user,
  stats = null,
  isStatsLoading = false,
  isStatsError = false,
  onRetryStats = null,
}) => {
  const displayName = user?.name || 'TaskFlow User';
  const displayEmail = user?.email || '';
  const memberSinceLabel = formatMemberSince(user?.createdAt);

  return (
    <section
      aria-label="Profile summary"
      className="rounded-[16px] border border-border bg-card p-6 shadow-[var(--shadow-sm)]"
    >
      <div className="flex flex-col items-center text-center">
        <Avatar name={displayName} size="xl" />

        <h2 className="mt-4 text-lg font-semibold text-primary-text break-words max-w-full">
          {displayName}
        </h2>

        {displayEmail && (
          <p className="mt-1 tf-secondary-text text-secondary-text break-all max-w-full">
            {displayEmail}
          </p>
        )}

        <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-border bg-app px-3 py-1 tf-small-label text-secondary-text">
          <Calendar className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
          <span>{memberSinceLabel}</span>
        </div>
      </div>

      <div className="mt-6">
        <ProfileStatistics
          stats={stats}
          isLoading={isStatsLoading}
          isError={isStatsError}
          onRetry={onRetryStats}
        />
      </div>
    </section>
  );
};
