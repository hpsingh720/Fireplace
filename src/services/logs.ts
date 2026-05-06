// ============================================================
// Logs Service – via Render API
// ============================================================

import { api } from './api';
import type { Log } from '../types';

export async function getUnusedLogs(userId: string): Promise<Log[]> {
  const data = await api<{ logs: Log[] }>('/logs?used=false');
  return data.logs || [];
}

export async function getAllLogs(userId: string): Promise<Log[]> {
  const data = await api<{ logs: Log[] }>('/logs');
  return data.logs || [];
}
