// ============================================================
// Milestones Routes
// ============================================================

import { Router, Request, Response } from 'express';
import pool from '../db';
import { requireAuth } from '../middleware/auth';

const router = Router();
router.use(requireAuth);

// ── GET /api/milestones?dream_id= ───────────────────────────
router.get('/', async (req: Request, res: Response) => {
  try {
    const { dream_id } = req.query;

    if (!dream_id) {
      res.status(400).json({ error: 'dream_id query parameter is required' });
      return;
    }

    // Verify the dream belongs to the user
    const dreamCheck = await pool.query(
      'SELECT id FROM dreams WHERE id = $1 AND user_id = $2',
      [dream_id, req.user!.userId]
    );

    if (dreamCheck.rows.length === 0) {
      res.status(404).json({ error: 'Dream not found' });
      return;
    }

    const result = await pool.query(
      'SELECT * FROM milestones WHERE dream_id = $1 ORDER BY "order" ASC',
      [dream_id]
    );

    res.json({ milestones: result.rows });
  } catch (err: any) {
    console.error('Get milestones error:', err);
    res.status(500).json({ error: 'Failed to get milestones' });
  }
});

// ── POST /api/milestones/:id/complete ────────────────────────
// Atomic: mark milestone complete + grant a log
router.post('/:id/complete', async (req: Request, res: Response) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Get milestone and verify ownership via dream → user
    const milestoneResult = await client.query(
      `SELECT m.id, m.dream_id, d.user_id
       FROM milestones m
       JOIN dreams d ON d.id = m.dream_id
       WHERE m.id = $1 AND d.user_id = $2`,
      [req.params.id, req.user!.userId]
    );

    if (milestoneResult.rows.length === 0) {
      await client.query('ROLLBACK');
      res.status(404).json({ error: 'Milestone not found or access denied' });
      return;
    }

    // Mark milestone as completed
    await client.query(
      `UPDATE milestones SET completed = true, completed_at = now()
       WHERE id = $1 AND completed = false`,
      [req.params.id]
    );

    // Grant a log
    await client.query(
      'INSERT INTO logs (user_id, used, created_at) VALUES ($1, false, now())',
      [req.user!.userId]
    );

    await client.query('COMMIT');
    res.json({ success: true });
  } catch (err: any) {
    await client.query('ROLLBACK');
    console.error('Complete milestone error:', err);
    res.status(500).json({ error: 'Failed to complete milestone' });
  } finally {
    client.release();
  }
});

export default router;
