// ============================================================
// Milestones Service
// ============================================================

import { supabase } from './supabase';
import type { Milestone } from '../types';

export async function getMilestones(dreamId: string): Promise<Milestone[]> {
  const { data, error } = await supabase
    .from('milestones')
    .select('*')
    .eq('dream_id', dreamId)
    .order('order', { ascending: true });

  if (error) throw error;
  return data || [];
}

export async function completeMilestone(milestoneId: string) {
  const { data, error } = await supabase.rpc('complete_milestone', {
    p_milestone_id: milestoneId,
  });

  if (error) throw error;
  return data;
}

export async function generateMilestones(dreamId: string, dreamTitle: string) {
  const { data, error } = await supabase.functions.invoke('generate-milestones', {
    body: { dream_id: dreamId, dream_title: dreamTitle },
  });

  if (error) throw error;
  return data;
}
