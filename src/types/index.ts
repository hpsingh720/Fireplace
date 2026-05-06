// ============================================================
// Fireplace App – Type Definitions
// ============================================================

export interface Dream {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  created_at: string;
}

export interface Milestone {
  id: string;
  dream_id: string;
  title: string;
  order: number;
  completed: boolean;
  completed_at: string | null;
  created_at: string;
}

export interface Log {
  id: string;
  user_id: string;
  used: boolean;
  created_at: string;
}

export interface FireState {
  user_id: string;
  intensity: number;
  display_intensity?: number;
  last_updated: string;
}

export interface DailyEntry {
  id: string;
  user_id: string;
  entry_text: string;
  ai_response: string | null;
  created_at: string;
}

// OpenAI Edge Function payloads
export interface GenerateMilestonesPayload {
  dream_id: string;
  dream_title: string;
}

export interface DailyFeedbackPayload {
  entry_text: string;
  dream_title: string;
}

export interface DailyFeedbackResponse {
  ai_response: string;
  entry_id: string;
}

// Fire intensity level for visual mapping
export type FireLevel = 'embers' | 'small' | 'medium' | 'roaring';

export function getFireLevel(intensity: number): FireLevel {
  if (intensity <= 0) return 'embers';
  if (intensity <= 3) return 'small';
  if (intensity <= 7) return 'medium';
  return 'roaring';
}
