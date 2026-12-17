import { AlertTriangle, LogOut, RefreshCw } from 'lucide-react';
import { Button } from '../components/ui/Button.jsx';
import { ProfileHeader } from '../components/profile/ProfileHeader.jsx';
import { ProfileSummary } from '../components/profile/ProfileSummary.jsx';
import { PersonalInformation } from '../components/profile/PersonalInformation.jsx';
import { SecuritySettings } from '../components/profile/SecuritySettings.jsx';
import { AppearanceSettings } from '../components/profile/AppearanceSettings.jsx';
import { ProfileSkeleton } from '../components/profile/ProfileSkeleton.jsx';
import { useProfile } from '../hooks/useProfile.js';
import { useUpdateProfile } from '../hooks/useUpdateProfile.js';
import { useChangePassword } from '../hooks/useChangePassword.js';
import { useTaskStats } from '../hooks/useTaskStats.js';
import { useTaskUi } from '../hooks/useTaskUi.js';
import { useTheme } from '../hooks/useTheme.js';

/**
 * Profile management workspace backed by GET /api/users/profile,
 * PATCH /api/users/profile, PATCH /api/users/change-password, and shared useTaskStats.
 */
export const Profile = () => {
  const profileQuery = useProfile();
  const updateProfileMutation = useUpdateProfile();
  const changePasswordMutation = useChangePassword();
  const statsQuery = useTaskStats();
  const { openLogoutDialog } = useTaskUi();
  const { theme, setTheme } = useTheme();

  const profileUser = profileQuery.data?.user || null;
  const stats = statsQuery.data?.stats || null;

  return (
    <div className="mx-auto w-full max-w-6xl">
      <ProfileHeader />

      {profileQuery.isLoading ? (
        <ProfileSkeleton />
      ) : profileQuery.isError || !profileUser ? (
        <div
          role="alert"
          className="rounded-[16px] border border-danger/30 bg-card p-6 shadow-[var(--shadow-sm)]"
        >
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-danger-bg text-danger">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="tf-card-heading text-primary-text">
                  Unable to load profile
                </h2>
                <p className="mt-1 tf-secondary-text text-secondary-text">
                  {profileQuery.error?.message ||
                    'We could not retrieve your profile details right now.'}
                </p>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              leftIcon={<RefreshCw className="h-4 w-4" />}
              onClick={() => void profileQuery.refetch()}
            >
              Retry
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,32fr)_minmax(0,68fr)]">
          {/* Left Column (~32%): Profile Summary & Personal Task Statistics */}
          <div className="lg:sticky lg:top-[100px]">
            <ProfileSummary
              user={profileUser}
              stats={stats}
              isStatsLoading={statsQuery.isLoading}
              isStatsError={statsQuery.isError}
              onRetryStats={() => void statsQuery.refetch()}
            />
          </div>

          {/* Right Column (~68%): Personal Info, Security, Appearance, Sign Out */}
          <div className="space-y-6">
            <PersonalInformation
              user={profileUser}
              onSaveProfile={updateProfileMutation.submitProfileUpdate}
              isSaving={updateProfileMutation.isPending}
            />

            <SecuritySettings
              onChangePassword={changePasswordMutation.submitPasswordChange}
              isUpdatingPassword={changePasswordMutation.isPending}
            />

            <AppearanceSettings theme={theme} onSelectTheme={setTheme} />

            <section
              aria-labelledby="signout-section-heading"
              className="rounded-[16px] border border-border bg-card p-6 shadow-[var(--shadow-sm)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-hover text-secondary-text">
                    <LogOut className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2
                      id="signout-section-heading"
                      className="tf-card-heading text-primary-text"
                    >
                      Sign Out
                    </h2>
                    <p className="mt-1 tf-secondary-text text-secondary-text">
                      End your active TaskFlow session on this device.
                    </p>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  leftIcon={<LogOut className="h-4 w-4" />}
                  onClick={openLogoutDialog}
                >
                  Sign Out
                </Button>
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
};
