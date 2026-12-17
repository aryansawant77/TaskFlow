import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { SidebarContent } from './Sidebar.jsx';
import { IconButton } from '../ui/IconButton.jsx';

/**
 * Mobile navigation drawer (< 768px) with backdrop overlay, Escape handling,
 * body scroll lock, route-selection auto-close, and focus restoration.
 */
export const MobileSidebar = ({
  isOpen,
  onClose,
  returnFocusRef,
  taskCounts = {},
  onLogoutRequest,
}) => {
  const drawerRef = useRef(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (!isOpen) {
      if (wasOpenRef.current && returnFocusRef?.current) {
        returnFocusRef.current.focus();
      }
      wasOpenRef.current = false;
      return undefined;
    }

    wasOpenRef.current = true;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      drawerRef.current?.focus();
    }, 10);

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen, onClose, returnFocusRef]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
        >
          {/* Backdrop Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px]"
            aria-hidden="true"
          />

          {/* Sliding Drawer */}
          <motion.aside
            ref={drawerRef}
            tabIndex={-1}
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="relative z-10 flex h-full w-[268px] max-w-[85vw] flex-col border-r border-border bg-sidebar shadow-[var(--shadow-md)] outline-none"
          >
            <div className="absolute right-3 top-4 z-10">
              <IconButton label="Close navigation menu" size="sm" onClick={onClose}>
                <X className="h-4 w-4" aria-hidden="true" />
              </IconButton>
            </div>

            <SidebarContent
              isCollapsed={false}
              taskCounts={taskCounts}
              onNavigate={onClose}
              onLogoutRequest={onLogoutRequest}
            />
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
