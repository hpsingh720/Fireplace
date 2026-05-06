// ============================================================
// Daily Entries Routes
// ============================================================

import { Router, Request, Response } from 'express';
import pool from '../db';
import { requireAuth } from '../middleware/auth';

const router = Router();
router.use(requireAuth);

// ── GET /api/daily-entries ───────────────────────────────────
router.get('/', async (req: Request, res: Response) => {
  try {
    const result = await pool.query(
      'SELECT * FROM daily_entries WHERE user_id = $1 ORDER BY created_at DESC',
      [req.user!.userId]
    );

    res.json({ daily_entries: result.rows });
  } catch (err: any) {
    console.error('Get daily entries error:', err);
    res.status(500).json({ error: 'Failed to get daily entries' });
  }
});

// ── GET /api/daily-entries/today ─────────────────────────────
router.get('/today', async (req: Request, res: Response) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const result = await pool.query(
      `SELECT * FROM daily_entries
       WHERE user_id = $1 AND created_at >= $2
       ORDER BY created_at DESC
       LIMIT 1`,
      [req.user!.userId, today.toISOString()]
    );

    res.json({ daily_entry: result.rows[0] || null });
  } catch (err: any) {
    console.error('Get today entry error:', err);
    res.status(500).json({ error: 'Failed to get today entry' });
  }
});

// ── POST /api/daily-entries ──────────────────────────────────
router.post('/', async (req: Request, res: Response) => {
  try {
    const { entry_text, ai_response } = req.body;

    if (!entry_text) {
      res.status(400).json({ error: 'entry_text is required' });
      return;
    }

    const result = await pool.query(
      `INSERT INTO daily_entries (user_id, entry_text, ai_response)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [req.user!.userId, entry_text, ai_response || null]
    );

    res.status(201).json({ daily_entry: result.rows[0] });
  } catch (err: any) {
    console.error('Create daily entry error:', err);
    res.status(500).json({ error: 'Failed to create daily entry' });
  }
});

export default router;
