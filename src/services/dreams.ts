// ============================================================
// Dreams Service
// ============================================================

import { supabase } from './supabase';
import type { Dream } from '../types';

export async function getDream(userId: string): Promise<Dream | null> {
  const { data, error } = await supabase
    .from('dreams')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (error && error.code === 'PGRST116') return null; // no rows
  if (error) throw error;
  return data;
}

export async function createDream(
  userId: string,
  title: string,
  description?: string
): Promise<Dream> {
  const { data, error } = await supabase
    .from('dreams')
    .insert({ user_id: userId, title, description: description || null })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteDream(dreamId: string): Promise<void> {
  const { error } = await supabase
    .from('dreams')
    .delete()
    .eq('id', dreamId);

  if (error) throw error;
}
