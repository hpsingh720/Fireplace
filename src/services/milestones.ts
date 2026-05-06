// ============================================================
// Milestones Service – via Render API
// ============================================================

import { api } from './api';
import type { Milestone } from '../types';

export async function getMilestones(dreamId: string): Promise<Milestone[]> {
  const data = await api<{ milestones: Milestone[] }>(
    `/milestones?dream_id=${dreamId}`
  );
  return data.milestones || [];
}

export async function completeMilestone(milestoneId: string) {
  const data = await api(`/milestones/${milestoneId}/complete`, {
    method: 'POST',
  });
  return data;
}

export async function generateMilestones(dreamId: string, dreamTitle: string) {
  const data = await api('/ai/milestones', {
    method: 'POST',
    body: { dream_id: dreamId, dream_title: dreamTitle },
  });
  return data;
}
