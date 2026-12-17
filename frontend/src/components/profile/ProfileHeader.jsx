import { PageHeader } from '../common/PageHeader.jsx';

/**
 * Consistent profile page header matching TaskFlow dashboard pages.
 */
export const ProfileHeader = ({
  title = 'My Profile',
  subtitle = 'Manage your personal information, security and appearance preferences.',
}) => {
  return <PageHeader title={title} subtitle={subtitle} className="mb-6" />;
};
