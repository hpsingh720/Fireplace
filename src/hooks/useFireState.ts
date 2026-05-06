// ============================================================
// useFireState Hook
// ============================================================

import { useState, useEffect, useCallback } from 'react';
import { getFireState, addLogToFire as addLogToFireService } from '../services/fire';
import type { FireState } from '../types';

export function useFireState(userId: string | undefined) {
  const [fireState, setFireState] = useState<FireState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchFireState = useCallback(async () => {
    if (!userId) return;
    try {
      setLoading(true);
      setError(null);
      const data = await getFireState(userId);
      setFireState(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchFireState();
  }, [fetchFireState]);

  const addLogToFire = async (logId: string) => {
    try {
      await addLogToFireService(logId);
      // Optimistic update — adding a log resets decay since last_updated becomes now()
      setFireState((prev) =>
        prev
          ? {
              ...prev,
              intensity: prev.intensity + 1,
              display_intensity: (prev.display_intensity ?? prev.intensity) + 1,
              last_updated: new Date().toISOString(),
            }
          : prev
      );
    } catch (err: any) {
      setError(err.message);
      await fetchFireState();
    }
  };

  return { fireState, loading, error, addLogToFire, refetch: fetchFireState };
}
