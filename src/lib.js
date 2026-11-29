import { useCallback, useEffect, useState } from 'react';

// 'YYYY-MM-DD' plus n days, computed in UTC to avoid timezone surprises.
export function addDays(date, n) {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

export const weekdayOf = (date) => {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
};

// Days shown in the booking date strip.
export function buildDays(startDate, count, openWeekdays) {
  return Array.from({ length: count }, (_, i) => {
    const date = addDays(startDate, i);
    const wd = weekdayOf(date);
    return { date, weekday: wd, open: openWeekdays.includes(wd) };
  });
}

// Tiny data-loading hook: { data, error, loading, reload }
export function useLoad(fn, deps) {
  const [state, setState] = useState({ data: null, error: '', loading: true });
  const [tick, setTick] = useState(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const stableFn = useCallback(fn, deps);
  useEffect(() => {
    let cancelled = false;
    setState((s) => ({ ...s, loading: true }));
    stableFn()
      .then((data) => !cancelled && setState({ data, error: '', loading: false }))
      .catch((e) => !cancelled && setState({ data: null, error: e.message, loading: false }));
    return () => { cancelled = true; };
  }, [stableFn, tick]);
  return { ...state, reload: () => setTick((t) => t + 1) };
}
