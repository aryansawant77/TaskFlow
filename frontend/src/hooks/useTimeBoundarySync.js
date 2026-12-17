import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { TZDate } from '@date-fns/tz';
import { format } from 'date-fns';
import { useAuth } from './useAuth.js';
import { DEFAULT_TIMEZONE } from '../utils/constants.js';
import { taskQueryKeys } from '../utils/taskQueryKeys.js';

const INACTIVITY_REFRESH_MS = 60 * 1000;
const MAX_TIMEOUT_MS = 2147483647;

/**
 * Computes milliseconds until the next 00:00:05 in Asia/Kolkata so midnight
 * transitions accurately refresh time-dependent Today/Overdue/Upcoming data.
 */
export const getMsUntilNextKolkataMidnight = (now = new Date()) => {
  const zoned = new TZDate(now, DEFAULT_TIMEZONE);
  const nextMidnight = new TZDate(
    zoned.getFullYear(),
    zoned.getMonth(),
    zoned.getDate() + 1,
    0,
    0,
    5,
    0,
    DEFAULT_TIMEZONE
  );
  return Math.max(1000, nextMidnight.getTime() - now.getTime());
};

export const getKolkataDateKey = (date = new Date()) =>
  format(new TZDate(date, DEFAULT_TIMEZONE), 'yyyy-MM-dd');

/**
 * Efficiently refreshes user-scoped task lists and dashboard statistics on:
 * 1. Asia/Kolkata calendar day rollover (midnight)
 * 2. The earliest pending task deadline passing (when provided)
 * 3. Returning to the tab/window after inactivity (>= 60s) or date change
 * Avoids continuous high-frequency polling.
 */
export const useTimeBoundarySync = ({
  enableMidnight = true,
  enableInactivity = true,
  nextDeadlineIso = null,
  onBoundaryTick = null,
} = {}) => {
  const queryClient = useQueryClient();
  const { user, isAuthenticated, isInitializing } = useAuth();
  const userId = user?.id || null;

  const lastRefreshAtRef = useRef(0);
  const lastDateKeyRef = useRef(getKolkataDateKey());

  // 1. Schedule next Asia/Kolkata midnight refresh
  useEffect(() => {
    if (!enableMidnight || isInitializing || !isAuthenticated || !userId) {
      return undefined;
    }

    lastRefreshAtRef.current = Date.now();
    let timerId = null;

    const scheduleMidnightRefresh = () => {
      const waitMs = Math.min(getMsUntilNextKolkataMidnight(), MAX_TIMEOUT_MS);
      timerId = window.setTimeout(() => {
        lastDateKeyRef.current = getKolkataDateKey();
        lastRefreshAtRef.current = Date.now();
        onBoundaryTick?.();
        void queryClient.invalidateQueries({
          queryKey: taskQueryKeys.allForUser(userId),
        });
        scheduleMidnightRefresh();
      }, waitMs);
    };

    scheduleMidnightRefresh();
    return () => {
      if (timerId !== null) {
        window.clearTimeout(timerId);
      }
    };
  }, [enableMidnight, isInitializing, isAuthenticated, userId, queryClient, onBoundaryTick]);

  // 2. Schedule targeted invalidation when the next upcoming/today deadline passes
  useEffect(() => {
    if (isInitializing || !isAuthenticated || !userId || !nextDeadlineIso) {
      return undefined;
    }

    const dueMs = new Date(nextDeadlineIso).getTime();
    if (!Number.isFinite(dueMs)) return undefined;

    const delayMs = dueMs - Date.now() + 1500;
    if (delayMs <= 0 || delayMs > 24 * 60 * 60 * 1000) {
      return undefined;
    }

    const timerId = window.setTimeout(() => {
      lastRefreshAtRef.current = Date.now();
      onBoundaryTick?.();
      void queryClient.invalidateQueries({
        queryKey: taskQueryKeys.allForUser(userId),
      });
    }, delayMs);

    return () => window.clearTimeout(timerId);
  }, [
    isInitializing,
    isAuthenticated,
    userId,
    nextDeadlineIso,
    queryClient,
    onBoundaryTick,
  ]);

  // 3. Refresh on tab return after inactivity or calendar-day change
  useEffect(() => {
    if (!enableInactivity || isInitializing || !isAuthenticated || !userId) {
      return undefined;
    }

    const maybeRefreshOnReturn = () => {
      if (document.visibilityState && document.visibilityState !== 'visible') {
        return;
      }

      const currentTime = Date.now();
      const currentDateKey = getKolkataDateKey(new Date(currentTime));
      const elapsed = currentTime - lastRefreshAtRef.current;

      if (
        elapsed >= INACTIVITY_REFRESH_MS ||
        currentDateKey !== lastDateKeyRef.current
      ) {
        lastRefreshAtRef.current = currentTime;
        lastDateKeyRef.current = currentDateKey;
        onBoundaryTick?.();
        void queryClient.invalidateQueries({
          queryKey: taskQueryKeys.allForUser(userId),
        });
      }
    };

    document.addEventListener('visibilitychange', maybeRefreshOnReturn);
    window.addEventListener('focus', maybeRefreshOnReturn);

    return () => {
      document.removeEventListener('visibilitychange', maybeRefreshOnReturn);
      window.removeEventListener('focus', maybeRefreshOnReturn);
    };
  }, [enableInactivity, isInitializing, isAuthenticated, userId, queryClient, onBoundaryTick]);
};
