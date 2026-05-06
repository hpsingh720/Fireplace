// ============================================================
// Fire State Service – via Render API
// ============================================================

import { api } from './api';
import type { FireState } from '../types';

export async function getFireState(userId: string): Promise<FireState> {
  const data = await api<{ fire_state: FireState }>('/fire');
  return data.fire_state;
}

export async function addLogToFire(logId: string) {
  const data = await api('/fire/add-log', {
    method: 'POST',
    body: { log_id: logId },
  });
  return data;
}

export async function initializeFireState(userId: string): Promise<FireState> {
  const data = await api<{ fire_state: FireState }>('/fire/init', {
    method: 'POST',
  });
  return data.fire_state;
}
