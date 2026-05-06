// ============================================================
// useDream Hook – Current user's dream
// ============================================================

import { useState, useEffect, useCallback } from 'react';
import { getDream, createDream as createDreamService, deleteDream } from '../services/dreams';
import { initializeFireState } from '../services/fire';
import { api } from '../services/api';
import type { Dream } from '../types';

export function useDream(userId: string | undefined) {
  const [dream, setDream] = useState<Dream | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDream = useCallback(async () => {
    if (!userId) return;
    try {
      setLoading(true);
      setError(null);
      const data = await getDream(userId);
      setDream(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchDream();
  }, [fetchDream]);

  const createDream = async (title: string, description?: string) => {
    if (!userId) throw new Error('Not authenticated');
    let newDream: Dream | null = null;
    try {
      setLoading(true);
      setError(null);
      newDream = await createDreamService(userId, title, description);
      setDream(newDream);

      // Initialize fire state for user
      await initializeFireState(userId);

      // Generate milestones via server-side Claude AI
      await api('/ai/milestones', {
        method: 'POST',
        body: { dream_id: newDream.id, dream_title: newDream.title },
      });

      return newDream;
    } catch (err: any) {
      // If the dream was created but milestones failed (e.g. AI content blocked),
      // roll back by deleting the dream so the user isn't stuck
      if (newDream) {
        try {
          await deleteDream(newDream.id);
        } catch {
          // Ignore cleanup errors
        }
        setDream(null);
      }
      setError(err.message);
      throw new Error(
        'Could not set up that dream — try rephrasing it and we\'ll give it another shot!'
      );
    } finally {
      setLoading(false);
    }
  };

  const removeDream = async () => {
    if (!dream) return;
    try {
      setLoading(true);
      await deleteDream(dream.id);
      setDream(null);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return { dream, loading, error, createDream, removeDream, refetch: fetchDream };
}
