// ============================================================
// Fire State Routes
// ============================================================

import { Router, Request, Response } from 'express';
import pool from '../db';
import { requireAuth } from '../middleware/auth';

const router = Router();
router.use(requireAuth);

// ── GET /api/fire ────────────────────────────────────────────
// Returns fire state with decay applied: intensity dims by 1
// per day of inactivity, but never goes below 0. Decay is
// calculated on read — the stored intensity is untouched so
// adding a log instantly restores the fire.
router.get('/', async (req: Request, res: Response) => {
  try {
    const result = await pool.query(
      'SELECT * FROM fire_state WHERE user_id = $1',
      [req.user!.userId]
    );

    // Return default if no fire state exists
    if (result.rows.length === 0) {
      res.json({
        fire_state: {
          user_id: req.user!.userId,
          intensity: 0,
          display_intensity: 0,
          last_updated: new Date().toISOString(),
        },
      });
      return;
    }

    const fireState = result.rows[0];

    // Calculate decay: -1 intensity per day since last log
    const lastUpdated = new Date(fireState.last_updated);
    const now = new Date();
    const msPerDay = 1000 * 60 * 60 * 24;
    const daysSinceLastLog = Math.floor((now.getTime() - lastUpdated.getTime()) / msPerDay);
    const displayIntensity = Math.max(0, fireState.intensity - daysSinceLastLog);

    res.json({
      fire_state: {
        ...fireState,
        display_intensity: displayIntensity,
      },
    });
  } catch (err: any) {
    console.error('Get fire state error:', err);
    res.status(500).json({ error: 'Failed to get fire state' });
  }
});

// ── POST /api/fire/init ──────────────────────────────────────
router.post('/init', async (req: Request, res: Response) => {
  try {
    const result = await pool.query(
      `INSERT INTO fire_state (user_id, intensity, last_updated)
       VALUES ($1, 0, now())
       ON CONFLICT (user_id)
       DO UPDATE SET last_updated = now()
       RETURNING *`,
      [req.user!.userId]
    );

    res.json({ fire_state: result.rows[0] });
  } catch (err: any) {
    console.error('Init fire state error:', err);
    res.status(500).json({ error: 'Failed to initialize fire state' });
  }
});

// ── POST /api/fire/add-log ───────────────────────────────────
// Atomic: mark log as used + increment fire intensity
router.post('/add-log', async (req: Request, res: Response) => {
  const client = await pool.connect();

  try {
    const { log_id } = req.body;

    if (!log_id) {
      res.status(400).json({ error: 'log_id is required' });
      return;
    }

    await client.query('BEGIN');

    // Mark log as used (verify ownership)
    const logResult = await client.query(
      `UPDATE logs SET used = true
       WHERE id = $1 AND used = false AND user_id = $2
       RETURNING user_id`,
      [log_id, req.user!.userId]
    );

    if (logResult.rows.length === 0) {
      await client.query('ROLLBACK');
      res.status(404).json({ error: 'Log not found, already used, or access denied' });
      return;
    }

    // Upsert fire state
    await client.query(
      `INSERT INTO fire_state (user_id, intensity, last_updated)
       VALUES ($1, 1, now())
       ON CONFLICT (user_id)
       DO UPDATE SET
         intensity = fire_state.intensity + 1,
         last_updated = now()`,
      [req.user!.userId]
    );

    await client.query('COMMIT');
    res.json({ success: true });
  } catch (err: any) {
    await client.query('ROLLBACK');
    console.error('Add log to fire error:', err);
    res.status(500).json({ error: 'Failed to add log to fire' });
  } finally {
    client.release();
  }
});

export default router;
