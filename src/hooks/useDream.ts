// ============================================================
// useDream Hook – Current user's dream
// ============================================================

import { useState, useEffect, useCallback } from 'react';
import { getDream, createDream as createDreamService, deleteDream } from '../services/dreams';
import { initializeFireState } from '../services/fire';
import { supabase } from '../services/supabase';
import type { Dream } from '../types';

// Fallback milestone generation when Edge Functions aren't deployed.
// Generates sensible placeholder milestones based on the dream title.
async function createFallbackMilestones(dreamId: string) {
  const fallback = [
    'Define what success looks like',
    'Research and gather resources',
    'Create a step-by-step action plan',
    'Complete the first small action',
    'Review progress and adjust',
    'Hit the halfway mark',
    'Push through to completion',
  ];

  const milestones = fallback.map((title, index) => ({
    dream_id: dreamId,
    title,
    order: index + 1,
    completed: false,
  }));

  const { error } = await supabase.from('milestones').insert(milestones);
  if (error) throw error;
}

// Try Edge Function first, fall back to local insert
async function generateMilestonesSafe(dreamId: string, dreamTitle: string) {
  try {
    const { data, error } = await supabase.functions.invoke('generate-milestones', {
      body: { dream_id: dreamId, dream_title: dreamTitle },
    });
    if (error) throw error;
    return data;
  } catch (err) {
    console.log('Edge Function not available, using fallback milestones:', err);
    await createFallbackMilestones(dreamId);
  }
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

      // Generate milestones (tries Edge Function, falls back to local)
      await generateMilestonesSafe(newDream.id, newDream.title);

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
