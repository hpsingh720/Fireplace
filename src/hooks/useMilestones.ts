// ============================================================
// useMilestones Hook
// ============================================================

import { useState, useEffect, useCallback } from 'react';
import { getMilestones, completeMilestone as completeMilestoneService } from '../services/milestones';
import type { Milestone } from '../types';

export function useMilestones(dreamId: string | undefined) {
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMilestones = useCallback(async () => {
    if (!dreamId) {
      setMilestones([]);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const data = await getMilestones(dreamId);
      setMilestones(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [dreamId]);

  useEffect(() => {
    fetchMilestones();
  }, [fetchMilestones]);

  const completeMilestone = async (milestoneId: string) => {
    try {
      await completeMilestoneService(milestoneId);
      // Optimistic update
      setMilestones((prev) =>
        prev.map((m) =>
          m.id === milestoneId
            ? { ...m, completed: true, completed_at: new Date().toISOString() }
            : m
        )
      );
    } catch (err: any) {
      setError(err.message);
      // Revert on error
      await fetchMilestones();
    }
  };

  const completedCount = milestones.filter((m) => m.completed).length;
  const totalCount = milestones.length;
  const progress = totalCount > 0 ? completedCount / totalCount : 0;

  return {
    milestones,
    loading,
    error,
    completeMilestone,
    refetch: fetchMilestones,
    completedCount,
    totalCount,
    progress,
  };
}
