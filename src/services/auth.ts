// ============================================================
// Auth Service – JWT-based auth via Render API
// ============================================================

import { api, setToken, removeToken } from './api';

interface AuthResponse {
  user: { id: string; email: string; created_at: string };
  token: string;
}

export async function signUp(email: string, password: string) {
  const data = await api<AuthResponse>('/auth/signup', {
    method: 'POST',
    body: { email, password },
    noAuth: true,
  });

  await setToken(data.token);
  return data;
}

export async function signIn(email: string, password: string) {
  const data = await api<AuthResponse>('/auth/signin', {
    method: 'POST',
    body: { email, password },
    noAuth: true,
  });

  await setToken(data.token);
  return data;
}

export async function signOut() {
  await removeToken();
}

export async function getCurrentUser() {
  const data = await api<{ user: { id: string; email: string; created_at: string } }>(
    '/auth/me'
  );
  return data.user;
}
