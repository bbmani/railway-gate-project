'use client';

import { useCallback, useEffect, useState } from 'react';

const IMPACT_STORAGE_KEY = 'hosur-gate-impact-count';

export function useCommuterImpact() {
  const [reportCount, setReportCount] = useState<number>(0);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(IMPACT_STORAGE_KEY);
      const parsed = Number(raw);
      if (Number.isFinite(parsed) && parsed > 0) {
        setReportCount(Math.floor(parsed));
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const recordContribution = useCallback(() => {
    setReportCount((prev) => {
      const next = prev + 1;
      try {
        localStorage.setItem(IMPACT_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  return { reportCount, recordContribution };
}
