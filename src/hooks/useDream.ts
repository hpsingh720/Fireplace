// ============================================================
// useDream Hook – Current user's dream
// ============================================================

import { useState, useEffect, useCallback } from 'react';
import { getDream, createDream as createDreamService, deleteDream } from '../services/dreams';
import { initializeFireState } from '../services/fire';
import { generateMilestonesWithAI } from '../services/ai';
import { supabase } from '../services/supabase';
import type { Dream } from '../types';

// Generate milestones using Claude AI and insert into Supabase
async function generateAndInsertMilestones(dreamId: string, dreamTitle: string) {
  const milestoneTitles = await generateMilestonesWithAI(dreamTitle);

  const milestones = milestoneTitles.map((title, index) => ({
    dream_id: dreamId,
    title,
    order: index + 1,
    completed: false,
  }));

  const { error } = await supabase.from('milestones').insert(milestones);
  if (error) throw error;
}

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
    try {
      setLoading(true);
      setError(null);
      const newDream = await createDreamService(userId, title, description);
      setDream(newDream);

      // Initialize fire state for user
      await initializeFireState(userId);

      // Generate milestones via Claude AI
      await generateAndInsertMilestones(newDream.id, newDream.title);

      return newDream;
    } catch (err: any) {
      setError(err.message);
      throw err;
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
