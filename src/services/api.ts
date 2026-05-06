// ============================================================
// API Client – Central fetch wrapper for Render backend
// ============================================================
// Replaces the Supabase client. Handles token storage,
// automatic auth headers, and consistent error handling.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../constants/config';

const TOKEN_KEY = 'fireplace_auth_token';

// ── Token Management ─────────────────────────────────────────

export async function getToken(): Promise<string | null> {
  return AsyncStorage.getItem(TOKEN_KEY);
}

export async function setToken(token: string): Promise<void> {
  await AsyncStorage.setItem(TOKEN_KEY, token);
}

export async function removeToken(): Promise<void> {
  await AsyncStorage.removeItem(TOKEN_KEY);
}

// ── API Fetch Wrapper ────────────────────────────────────────

interface ApiOptions {
  method?: string;
  body?: any;
  /** Set to true for routes that don't require auth (signup, signin) */
  noAuth?: boolean;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

/**
 * Make an authenticated request to the Fireplace API.
 * Automatically attaches the JWT token from storage.
 */
export async function api<T = any>(
  endpoint: string,
  options: ApiOptions = {}
): Promise<T> {
  const { method = 'GET', body, noAuth = false } = options;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (!noAuth) {
    const token = await getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new ApiError(
      data.error || `Request failed with status ${response.status}`,
      response.status
    );
  }

  return data as T;
}
