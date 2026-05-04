// ============================================================
// Daily Entries Service
// ============================================================

import { supabase } from './supabase';
import { generateDailyFeedbackWithAI } from './ai';
import type { DailyEntry } from '../types';

export async function getDailyEntries(userId: string): Promise<DailyEntry[]> {
  const { data, error } = await supabase
    .from('daily_entries')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function getTodayEntry(userId: string): Promise<DailyEntry | null> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const { data, error } = await supabase
    .from('daily_entries')
    .select('*')
    .eq('user_id', userId)
    .gte('created_at', today.toISOString())
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  if (error && error.code === 'PGRST116') return null;
  if (error) throw error;
  return data;
}

export async function submitDailyEntry(
  entryText: string,
  dreamTitle: string
) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  // Get personalized AI feedback via Claude
  let aiResponse: string;
  try {
    aiResponse = await generateDailyFeedbackWithAI(dreamTitle, entryText);
  } catch (err) {
    console.warn('AI feedback failed, using fallback:', err);
    aiResponse = "Great progress! Every step forward counts. Keep going! 🔥";
  }

  const { data, error: insertError } = await supabase
    .from('daily_entries')
    .insert({
      user_id: user.id,
      entry_text: entryText,
      ai_response: aiResponse,
    })
    .select()
    .single();

  if (insertError) throw insertError;
  return { entry: data, ai_response: aiResponse };
}
