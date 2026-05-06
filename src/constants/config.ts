// ============================================================
// Fireplace App – Configuration
// ============================================================

// API server URL (Render backend)
export const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3001/api';

// Feature flags
export const FEATURES = {
  NOTIFICATIONS_ENABLED: true,
  DAILY_ENTRY_LIMIT: 1, // max entries per day, 0 = unlimited
  MAX_MILESTONES: 7,
} as const;
