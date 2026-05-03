// ============================================================
// Logs Service
// ============================================================

import { supabase } from './supabase';
import type { Log } from '../types';

export async function getUnusedLogs(userId: string): Promise<Log[]> {
  const { data, error } = await supabase
    .from('logs')
    .select('*')
    .eq('user_id', userId)
    .eq('used', false)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function getAllLogs(userId: string): Promise<Log[]> {
  const { data, error } = await supabase
    .from('logs')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}
