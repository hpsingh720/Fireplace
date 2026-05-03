// ============================================================
// useLogs Hook
// ============================================================

import { useState, useEffect, useCallback } from 'react';
import { getUnusedLogs, getAllLogs } from '../services/logs';
import type { Log } from '../types';

export function useLogs(userId: string | undefined) {
  const [unusedLogs, setUnusedLogs] = useState<Log[]>([]);
  const [allLogs, setAllLogs] = useState<Log[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchLogs = useCallback(async () => {
    if (!userId) return;
    try {
      setLoading(true);
      setError(null);
      const [unused, all] = await Promise.all([
        getUnusedLogs(userId),
        getAllLogs(userId),
      ]);
      setUnusedLogs(unused);
      setAllLogs(all);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  return {
    unusedLogs,
    allLogs,
    unusedCount: unusedLogs.length,
    totalCount: allLogs.length,
    loading,
    error,
    refetch: fetchLogs,
  };
}
