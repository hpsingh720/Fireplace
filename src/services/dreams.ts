// ============================================================
// Dreams Service – via Render API
// ============================================================

import { api } from './api';
import type { Dream } from '../types';

export async function getDream(userId: string): Promise<Dream | null> {
  // userId is kept in signature for compatibility but the server
  // determines ownership from the JWT token
  const data = await api<{ dream: Dream | null }>('/dreams');
  return data.dream;
}

export async function createDream(
  userId: string,
  title: string,
  description?: string
): Promise<Dream> {
  const data = await api<{ dream: Dream }>('/dreams', {
    method: 'POST',
    body: { title, description: description || null },
  });
  return data.dream;
}

export async function deleteDream(dreamId: string): Promise<void> {
  await api(`/dreams/${dreamId}`, { method: 'DELETE' });
}
