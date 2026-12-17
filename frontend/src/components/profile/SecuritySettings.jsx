import { useState } from 'react';
import { KeyRound, ShieldCheck } from 'lucide-react';
import { Button } from '../ui/Button.jsx';
import { Modal } from '../ui/Modal.jsx';
import { ChangePasswordForm } from './ChangePasswordForm.jsx';

/**
 * Password & Security section card opening an accessible, scrollable
 * Change Password modal.
 */
export const SecuritySettings = ({
  onChangePassword,
  isUpdatingPassword = false,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleCloseModal = () => {
    if (isUpdatingPassword) return;
    setIsModalOpen(false);
  };

  return (
    <>
      <section
        aria-labelledby="security-settings-heading"
        className="rounded-[16px] border border-border bg-card p-6 shadow-[var(--shadow-sm)]"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-brand-light text-brand">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="security-settings-heading"
                className="tf-card-heading text-primary-text"
              >
                Password &amp; Security
              </h2>
              <p className="mt-1 tf-secondary-text text-secondary-text">
                Use a strong password of at least 15 characters to protect your
                personal workspace. Updating your password signs out all active
                sessions.
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            leftIcon={<KeyRound className="h-4 w-4" />}
            onClick={() => setIsModalOpen(true)}
          >
            Change Password
          </Button>
        </div>
      </section>

      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title="Change Password"
        description="Enter your current password and choose a new password with at least 15 characters."
        size="md"
        className="max-h-[90vh] overflow-y-auto"
      >
        <ChangePasswordForm
          onSubmitPassword={onChangePassword}
          onCancel={handleCloseModal}
          isSubmittingExternal={isUpdatingPassword}
        />
      </Modal>
    </>
  );
};
