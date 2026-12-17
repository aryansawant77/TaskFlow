import { CalendarDays, Moon, Sun, Sunrise } from 'lucide-react';
import { formatTaskDateTime, toZonedDate } from '../../utils/dateUtils.js';
import { getTodayGreetingSubtitle } from '../../utils/dashboardUtils.js';
import { DEFAULT_TIMEZONE } from '../../utils/constants.js';

const getTimeGreeting = (now = new Date()) => {
  const zoned = toZonedDate(now, DEFAULT_TIMEZONE);
  const hour = zoned ? zoned.getHours() : now.getHours();

  if (hour >= 5 && hour < 12) {
    return { text: 'Good morning', Icon: Sunrise, iconClass: 'text-warning' };
  }
  if (hour >= 12 && hour < 17) {
    return { text: 'Good afternoon', Icon: Sun, iconClass: 'text-warning' };
  }
  return { text: 'Good evening', Icon: Moon, iconClass: 'text-brand' };
};

/**
 * Compact personalized dashboard welcome header displaying time-based greeting,
 * real todayTasks remaining subtitle, and current Asia/Kolkata date.
 */
export const WelcomeHeader = ({ user, stats = null, now = new Date() }) => {
  const firstName = user?.name?.trim().split(/\s+/)[0] || 'there';
  const { text: greetingText, Icon: GreetingIcon, iconClass } = getTimeGreeting(now);
  const formattedDate = formatTaskDateTime(now, 'EEEE, d MMMM yyyy', DEFAULT_TIMEZONE);
  const subtitle = getTodayGreetingSubtitle(stats);

  return (
    <section
      aria-label="Dashboard greeting"
      className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
    >
      <div className="min-w-0">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border border-border bg-card shadow-xs">
            <GreetingIcon className={`h-4 w-4 ${iconClass}`} aria-hidden="true" />
          </span>
          <h1 className="tf-page-title truncate text-primary-text">
            {greetingText}, {firstName}!
          </h1>
        </div>
        <p className="mt-1.5 tf-secondary-text text-secondary-text">{subtitle}</p>
      </div>

      <div className="inline-flex shrink-0 items-center gap-2 self-start rounded-[10px] border border-border bg-card px-3.5 py-2 tf-small-label text-secondary-text shadow-xs sm:self-auto">
        <CalendarDays className="h-4 w-4 text-brand" aria-hidden="true" />
        <span>{formattedDate}</span>
      </div>
    </section>
  );
};
