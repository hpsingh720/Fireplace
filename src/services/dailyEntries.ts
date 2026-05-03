// ============================================================
// Daily Entries Service
// ============================================================

import { supabase } from './supabase';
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
  // Try Edge Function first
  try {
    const { data, error } = await supabase.functions.invoke('daily-feedback', {
      body: { entry_text: entryText, dream_title: dreamTitle },
    });
    if (error) throw error;
    return data;
  } catch (err) {
    console.log('Edge Function not available, saving entry locally:', err);

    // Fallback: insert directly with a placeholder AI response
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const fallbackResponses = [
      "Great progress! Every step forward counts. Keep going! 🔥",
      "You're building momentum — that's what matters most! 💪",
      "Consistency is the key to greatness. You showed up today! ⭐",
      "One day at a time. You're closer than you think! 🌟",
      "The fact that you logged this means you care. That's powerful! 🚀",
    ];
    const aiResponse = fallbackResponses[Math.floor(Math.random() * fallbackResponses.length)];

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
}
