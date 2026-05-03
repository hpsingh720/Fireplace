// ============================================================
// Fire State Service
// ============================================================

import { supabase } from './supabase';
import type { FireState } from '../types';

export async function getFireState(userId: string): Promise<FireState> {
  const { data, error } = await supabase
    .from('fire_state')
    .select('*')
    .eq('user_id', userId)
    .single();

  // If no fire state exists yet, return a default
  if (error && error.code === 'PGRST116') {
    return { user_id: userId, intensity: 0, last_updated: new Date().toISOString() };
  }
  if (error) throw error;
  return data;
}

export async function addLogToFire(logId: string) {
  const { data, error } = await supabase.rpc('add_log_to_fire', {
    p_log_id: logId,
  });

  if (error) throw error;
  return data;
}

export async function initializeFireState(userId: string): Promise<FireState> {
  const { data, error } = await supabase
    .from('fire_state')
    .upsert({ user_id: userId, intensity: 0, last_updated: new Date().toISOString() })
    .select()
    .single();

  if (error) throw error;
  return data;
}
