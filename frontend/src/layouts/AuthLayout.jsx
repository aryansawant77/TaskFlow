import { Link, Outlet, useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import { BrandLogo } from '../components/common/BrandLogo.jsx';
import { ThemeToggle } from '../components/layout/ThemeToggle.jsx';
import { AuthIllustration } from '../components/auth/AuthIllustration.jsx';
import { APP_NAME, ROUTES } from '../utils/constants.js';

const AUTH_COPY = {
  [ROUTES.LOGIN]: {
    headlineLine1: 'Organize your day.',
    headlineLine2: 'Achieve more.',
    description:
      'Stay on top of your tasks, manage deadlines and make progress every day.',
  },
  [ROUTES.REGISTER]: {
    headlineLine1: 'Your productivity',
    headlineLine2: 'starts here.',
    description:
      'Create your personal workspace and bring your daily tasks together in one place.',
  },
};

/**
 * Split-screen authentication layout (no dashboard sidebar or navbar).
 * Tablet/Desktop: indigo-violet branding panel on left, centered form on right.
 * Mobile (<768px): compact header branding + accessible single-column scrollable form.
 */
export const AuthLayout = () => {
  const location = useLocation();
  const copy = AUTH_COPY[location.pathname] || AUTH_COPY[ROUTES.LOGIN];

  return (
    <div className="flex min-h-screen flex-col md:flex-row bg-white dark:bg-[#0F172A] text-primary-text">
      {/* Left Branding & Illustration Panel (Tablet & Desktop) */}
      <aside
        aria-label="TaskFlow overview"
        className="relative hidden md:flex md:w-[44%] lg:w-1/2 flex-col justify-between overflow-hidden bg-gradient-to-br from-[#4338CA] via-[#4F46E5] to-[#6D28D9] p-8 lg:p-12 text-white"
      >
        {/* Subtle grid pattern & radial glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.45) 1px, transparent 0)',
            backgroundSize: '24px 24px',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-indigo-300/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-violet-400/25 blur-3xl"
        />

        {/* Top Logo */}
        <div className="relative z-10">
          <Link to={ROUTES.DASHBOARD} className="inline-flex items-center gap-2.5 rounded-[8px]">
            <span
              className="inline-flex h-9 w-9 items-center justify-center rounded-[9px] bg-white/15 border border-white/25"
              aria-hidden="true"
            >
              <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
                <path
                  d="M5.5 12.5L10 17L18.5 7.5"
                  stroke="#FFFFFF"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span className="text-lg font-bold tracking-tight text-white">
              {APP_NAME}
            </span>
          </Link>
        </div>

        {/* Center Illustration */}
        <div className="relative z-10 my-6 md:scale-90 lg:scale-100 origin-center">
          <AuthIllustration />
        </div>

        {/* Bottom Marketing Headline */}
        <div className="relative z-10 max-w-md space-y-3">
          <h2 className="text-2xl font-bold leading-tight tracking-tight lg:text-3xl text-white">
            {copy.headlineLine1}
            <br />
            {copy.headlineLine2}
          </h2>
          <p className="text-sm leading-relaxed text-indigo-100/90 lg:text-[15px]">
            {copy.description}
          </p>
        </div>
      </aside>

      {/* Right Authentication Form Panel */}
      <div className="flex flex-1 flex-col md:w-[56%] lg:w-1/2 bg-white dark:bg-[#0F172A]">
        {/* Top Utility Row (Compact mobile brand + upper-right ThemeToggle) */}
        <header className="flex items-center justify-between px-5 pt-5 sm:px-8 sm:pt-6">
          <div className="md:hidden">
            <Link to={ROUTES.DASHBOARD} className="rounded-[8px]">
              <BrandLogo size="sm" />
            </Link>
          </div>
          <div className="ml-auto">
            <ThemeToggle showLabel />
          </div>
        </header>

        {/* Centered Form Container */}
        <main id="main-content" tabIndex={-1} className="flex flex-1 items-center justify-center px-5 py-8 sm:px-8 lg:px-12 outline-none">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="w-full max-w-[420px]"
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  );
};
