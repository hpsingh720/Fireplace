// ============================================================
// Logs Routes
// ============================================================

import { Router, Request, Response } from 'express';
import pool from '../db';
import { requireAuth } from '../middleware/auth';

const router = Router();
router.use(requireAuth);

// ── GET /api/logs ────────────────────────────────────────────
// Optional query: ?used=false to get only unused logs
router.get('/', async (req: Request, res: Response) => {
  try {
    const { used } = req.query;

    let query = 'SELECT * FROM logs WHERE user_id = $1';
    const params: any[] = [req.user!.userId];

    if (used !== undefined) {
      query += ' AND used = $2';
      params.push(used === 'true');
    }

    query += ' ORDER BY created_at DESC';

    const result = await pool.query(query, params);
    res.json({ logs: result.rows });
  } catch (err: any) {
    console.error('Get logs error:', err);
    res.status(500).json({ error: 'Failed to get logs' });
  }
});

export default router;
