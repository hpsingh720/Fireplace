// ============================================================
// Fireplace App – Configuration
// ============================================================

// Supabase config — replace with actual values
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://your-project.supabase.co';
export const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'your-anon-key';

// Feature flags
export const FEATURES = {
  NOTIFICATIONS_ENABLED: true,
  DAILY_ENTRY_LIMIT: 1, // max entries per day, 0 = unlimited
  MAX_MILESTONES: 7,
} as const;
