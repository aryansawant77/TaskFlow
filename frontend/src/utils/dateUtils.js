import { format, isValid, parseISO } from 'date-fns';
import { TZDate } from '@date-fns/tz';
import { DEFAULT_TIMEZONE } from './constants.js';

/**
 * Converts a Date or ISO string into a TZDate in the target IANA timezone.
 * @param {string | Date} value
 * @param {string} [timeZone=DEFAULT_TIMEZONE]
 * @returns {TZDate | null}
 */
export const toZonedDate = (value, timeZone = DEFAULT_TIMEZONE) => {
  if (!value) return null;
  const dateObj = typeof value === 'string' ? parseISO(value) : value;
  if (!isValid(dateObj)) return null;
  return new TZDate(dateObj, timeZone);
};

/**
 * Formats an ISO timestamp or Date in the application's default timezone (Asia/Kolkata).
 */
export const formatTaskDateTime = (
  value,
  pattern = 'MMM d, yyyy · h:mm a',
  timeZone = DEFAULT_TIMEZONE
) => {
  const zoned = toZonedDate(value, timeZone);
  if (!zoned) return '';
  return format(zoned, pattern);
};

export const formatTaskDate = (value, timeZone = DEFAULT_TIMEZONE) =>
  formatTaskDateTime(value, 'd MMM yyyy', timeZone);

export const formatTaskTime = (value, timeZone = DEFAULT_TIMEZONE) =>
  formatTaskDateTime(value, 'h:mm a', timeZone);

/**
 * Returns [startMs, endMs) UTC millisecond boundaries for today in Asia/Kolkata.
 */
export const getTodayBoundsMs = (referenceDate = new Date(), timeZone = DEFAULT_TIMEZONE) => {
  const zonedNow = toZonedDate(referenceDate, timeZone);
  const start = new TZDate(
    zonedNow.getFullYear(),
    zonedNow.getMonth(),
    zonedNow.getDate(),
    0,
    0,
    0,
    0,
    timeZone
  );
  const end = new TZDate(
    zonedNow.getFullYear(),
    zonedNow.getMonth(),
    zonedNow.getDate() + 1,
    0,
    0,
    0,
    0,
    timeZone
  );
  return { startMs: start.getTime(), endMs: end.getTime() };
};

/**
 * Returns [startMs, endMs) UTC millisecond boundaries for "today", "tomorrow",
 * or "this-week" (Monday through Sunday) in Asia/Kolkata.
 */
export const getZonedDueBoundsMs = (
  dueKey,
  referenceDate = new Date(),
  timeZone = DEFAULT_TIMEZONE
) => {
  const zonedNow = toZonedDate(referenceDate, timeZone);
  if (!zonedNow) return null;

  const year = zonedNow.getFullYear();
  const month = zonedNow.getMonth();
  const day = zonedNow.getDate();

  if (dueKey === 'today') {
    return {
      startMs: new TZDate(year, month, day, 0, 0, 0, 0, timeZone).getTime(),
      endMs: new TZDate(year, month, day + 1, 0, 0, 0, 0, timeZone).getTime(),
    };
  }

  if (dueKey === 'tomorrow') {
    return {
      startMs: new TZDate(year, month, day + 1, 0, 0, 0, 0, timeZone).getTime(),
      endMs: new TZDate(year, month, day + 2, 0, 0, 0, 0, timeZone).getTime(),
    };
  }

  if (dueKey === 'this-week') {
    // getDay(): 0 = Sun, 1 = Mon, ..., 6 = Sat -> days since Monday
    const daysSinceMonday = (zonedNow.getDay() + 6) % 7;
    const mondayDay = day - daysSinceMonday;
    return {
      startMs: new TZDate(year, month, mondayDay, 0, 0, 0, 0, timeZone).getTime(),
      endMs: new TZDate(year, month, mondayDay + 7, 0, 0, 0, 0, timeZone).getTime(),
    };
  }

  return null;
};

/**
 * Formats a human-friendly relative deadline label ("Today, 5:00 PM", "Tomorrow, 10:00 AM", "In 3 days")
 * consistent with Asia/Kolkata calendar days.
 */
export const formatRelativeDeadline = (
  dueDateValue,
  referenceDate = new Date(),
  timeZone = DEFAULT_TIMEZONE
) => {
  const zonedDue = toZonedDate(dueDateValue, timeZone);
  const zonedNow = toZonedDate(referenceDate, timeZone);
  if (!zonedDue || !zonedNow) return '';

  const startDue = new TZDate(
    zonedDue.getFullYear(),
    zonedDue.getMonth(),
    zonedDue.getDate(),
    0,
    0,
    0,
    0,
    timeZone
  );
  const startNow = new TZDate(
    zonedNow.getFullYear(),
    zonedNow.getMonth(),
    zonedNow.getDate(),
    0,
    0,
    0,
    0,
    timeZone
  );

  const dayDiff = Math.round(
    (startDue.getTime() - startNow.getTime()) / (24 * 60 * 60 * 1000)
  );
  const timeStr = format(zonedDue, 'h:mm a');

  if (dayDiff === 0) return `Today, ${timeStr}`;
  if (dayDiff === 1) return `Tomorrow, ${timeStr}`;
  if (dayDiff > 1) return `In ${dayDiff} days`;
  if (dayDiff === -1) return `Yesterday, ${timeStr}`;
  return `${Math.abs(dayDiff)} days ago`;
};

/**
 * Returns a friendly deadline summary respecting completion state:
 * completed tasks are never labeled overdue.
 */
export const getRelativeDeadline = (
  dueDateValue,
  isCompleted = false,
  referenceDate = new Date(),
  timeZone = DEFAULT_TIMEZONE
) => {
  const zonedDue = toZonedDate(dueDateValue, timeZone);
  const zonedNow = toZonedDate(referenceDate, timeZone);
  if (!zonedDue || !zonedNow) return '';

  const dueMs = zonedDue.getTime();
  const nowMs = zonedNow.getTime();
  const startDue = new TZDate(
    zonedDue.getFullYear(),
    zonedDue.getMonth(),
    zonedDue.getDate(),
    0,
    0,
    0,
    0,
    timeZone
  );
  const startNow = new TZDate(
    zonedNow.getFullYear(),
    zonedNow.getMonth(),
    zonedNow.getDate(),
    0,
    0,
    0,
    0,
    timeZone
  );
  const dayDiff = Math.round(
    (startDue.getTime() - startNow.getTime()) / (24 * 60 * 60 * 1000)
  );
  const timeStr = format(zonedDue, 'h:mm a');

  if (!isCompleted && dueMs < nowMs) {
    if (dayDiff < 0) {
      const daysOverdue = Math.abs(dayDiff);
      return `Overdue by ${daysOverdue} ${daysOverdue === 1 ? 'day' : 'days'}`;
    }
    const hoursOverdue = Math.max(1, Math.floor((nowMs - dueMs) / (60 * 60 * 1000)));
    if (nowMs - dueMs < 60 * 60 * 1000) {
      const mins = Math.max(1, Math.floor((nowMs - dueMs) / (60 * 1000)));
      return `Overdue by ${mins}m`;
    }
    return `Overdue by ${hoursOverdue}h`;
  }

  if (dayDiff === 0) return `Today, ${timeStr}`;
  if (dayDiff === 1) return `Tomorrow, ${timeStr}`;
  return `${format(zonedDue, 'd MMM yyyy')}, ${timeStr}`;
};

export const getZonedDateInputValue = (value, timeZone = DEFAULT_TIMEZONE) => {
  const zoned = toZonedDate(value, timeZone);
  if (!zoned) return '';
  return format(zoned, 'yyyy-MM-dd');
};

export const getZonedTimeInputValue = (value, timeZone = DEFAULT_TIMEZONE) => {
  const zoned = toZonedDate(value, timeZone);
  if (!zoned) return '';
  return format(zoned, 'HH:mm');
};

/**
 * Combines YYYY-MM-DD and HH:mm in Asia/Kolkata into a UTC ISO 8601 timestamp.
 */
export const combineZonedDateTimeToIso = (
  dateStr,
  timeStr,
  timeZone = DEFAULT_TIMEZONE
) => {
  if (!dateStr || !timeStr) return null;
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr).trim());
  const timeMatch = /^(\d{2}):(\d{2})$/.exec(String(timeStr).trim());
  if (!dateMatch || !timeMatch) return null;

  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);
  const hour = Number(timeMatch[1]);
  const minute = Number(timeMatch[2]);

  const zoned = new TZDate(year, month - 1, day, hour, minute, 0, 0, timeZone);
  if (
    Number.isNaN(zoned.getTime()) ||
    zoned.getFullYear() !== year ||
    zoned.getMonth() !== month - 1 ||
    zoned.getDate() !== day
  ) {
    return null;
  }

  return new Date(zoned.getTime()).toISOString();
};

/**
 * Returns YYYY-MM-DD date string for Today, Tomorrow, or Next Week (+7 days) in Asia/Kolkata.
 */
export const getDateShortcutValue = (
  shortcut,
  referenceDate = new Date(),
  timeZone = DEFAULT_TIMEZONE
) => {
  const zonedNow = toZonedDate(referenceDate, timeZone);
  if (!zonedNow) return '';

  const offsets = {
    today: 0,
    tomorrow: 1,
    'next-week': 7,
  };
  const dayOffset = offsets[shortcut] ?? 0;
  const target = new TZDate(
    zonedNow.getFullYear(),
    zonedNow.getMonth(),
    zonedNow.getDate() + dayOffset,
    12,
    0,
    0,
    0,
    timeZone
  );
  return format(target, 'yyyy-MM-dd');
};

/**
 * Formats an account creation timestamp as "Member since Month YYYY" in Asia/Kolkata.
 */
export const formatMemberSince = (createdAt, timeZone = DEFAULT_TIMEZONE) => {
  const zoned = toZonedDate(createdAt, timeZone);
  if (!zoned) return 'Member since —';
  return `Member since ${format(zoned, 'MMMM yyyy')}`;
};
