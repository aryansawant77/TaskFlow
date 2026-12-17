/**
 * Timezone-aware date boundary helpers for TaskFlow.
 * MongoDB stores all Date values in UTC; date filters ("today", "tomorrow",
 * "this-week") are evaluated in the documented default timezone: Asia/Kolkata.
 */

export const DEFAULT_TIMEZONE = 'Asia/Kolkata';

const WEEKDAY_FROM_MONDAY = {
  Mon: 0,
  Tue: 1,
  Wed: 2,
  Thu: 3,
  Fri: 4,
  Sat: 5,
  Sun: 6,
};

/**
 * Extracts calendar components of a UTC Date as observed in the target IANA timezone.
 * @param {Date} date
 * @param {string} timeZone
 */
const getZonedParts = (date, timeZone = DEFAULT_TIMEZONE) => {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });

  const parts = {};
  for (const part of formatter.formatToParts(date)) {
    if (part.type !== 'literal') {
      parts[part.type] = part.value;
    }
  }

  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    weekday: parts.weekday,
    hour: Number(parts.hour),
    minute: Number(parts.minute),
    second: Number(parts.second),
  };
};

/**
 * Computes the UTC Date representing 00:00:00.000 of a local calendar date
 * (with optional day offset) in the target IANA timezone.
 * @param {number} year
 * @param {number} month - 1-based month
 * @param {number} day - 1-based day (supports overflow/underflow via Date.UTC)
 * @param {string} timeZone
 * @returns {Date}
 */
const getStartOfZonedDayUtc = (year, month, day, timeZone = DEFAULT_TIMEZONE) => {
  const utcGuessMs = Date.UTC(year, month - 1, day, 0, 0, 0, 0);
  const zonedAtGuess = getZonedParts(new Date(utcGuessMs), timeZone);
  const zonedAsUtcMs = Date.UTC(
    zonedAtGuess.year,
    zonedAtGuess.month - 1,
    zonedAtGuess.day,
    zonedAtGuess.hour,
    zonedAtGuess.minute,
    zonedAtGuess.second,
    0
  );
  const offsetMs = zonedAsUtcMs - utcGuessMs;
  return new Date(utcGuessMs - offsetMs);
};

/**
 * Returns [start, end) UTC Date boundaries (inclusive start, exclusive end)
 * for "today", "tomorrow", or "this-week" (Monday through Sunday) in the given timezone.
 * @param {'today' | 'tomorrow' | 'this-week'} rangeKey
 * @param {Date} [referenceDate=new Date()]
 * @param {string} [timeZone=DEFAULT_TIMEZONE]
 * @returns {{ start: Date, end: Date }}
 */
export const getZonedDateBounds = (
  rangeKey,
  referenceDate = new Date(),
  timeZone = DEFAULT_TIMEZONE
) => {
  const { year, month, day, weekday } = getZonedParts(referenceDate, timeZone);

  if (rangeKey === 'today') {
    return {
      start: getStartOfZonedDayUtc(year, month, day, timeZone),
      end: getStartOfZonedDayUtc(year, month, day + 1, timeZone),
    };
  }

  if (rangeKey === 'tomorrow') {
    return {
      start: getStartOfZonedDayUtc(year, month, day + 1, timeZone),
      end: getStartOfZonedDayUtc(year, month, day + 2, timeZone),
    };
  }

  if (rangeKey === 'this-week') {
    const daysSinceMonday = WEEKDAY_FROM_MONDAY[weekday] ?? 0;
    const mondayDay = day - daysSinceMonday;
    return {
      start: getStartOfZonedDayUtc(year, month, mondayDay, timeZone),
      end: getStartOfZonedDayUtc(year, month, mondayDay + 7, timeZone),
    };
  }

  throw new Error(`Unsupported date range key: ${rangeKey}`);
};

/**
 * Escapes regular expression special characters for safe partial text matching.
 * @param {string} input
 * @returns {string}
 */
export const escapeRegex = (input) => input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
