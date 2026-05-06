// ============================================================
// Daily Entries Service – via Render API
// ============================================================

import { api } from './api';
import type { DailyEntry } from '../types';

export async function getDailyEntries(userId: string): Promise<DailyEntry[]> {
  const data = await api<{ daily_entries: DailyEntry[] }>('/daily-entries');
  return data.daily_entries || [];
}

export async function getTodayEntry(userId: string): Promise<DailyEntry | null> {
  const data = await api<{ daily_entry: DailyEntry | null }>(
    '/daily-entries/today'
  );
  return data.daily_entry;
}

export async function submitDailyEntry(
  entryText: string,
  dreamTitle: string
) {
  // Get AI feedback from server first
  let aiResponse: string;
  try {
    const feedbackData = await api<{ ai_response: string }>('/ai/feedback', {
      method: 'POST',
      body: { dream_title: dreamTitle, entry_text: entryText },
    });
    aiResponse = feedbackData.ai_response;
  } catch (err) {
    console.warn('AI feedback failed, using fallback:', err);
    aiResponse = "Great progress! Every step forward counts. Keep going! 🔥";
  }

  // Save the entry with AI response
  const data = await api<{ daily_entry: DailyEntry }>('/daily-entries', {
    method: 'POST',
    body: { entry_text: entryText, ai_response: aiResponse },
  });

  return { entry: data.daily_entry, ai_response: aiResponse };
}
