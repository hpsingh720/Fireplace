// ============================================================
// Dreams Routes – CRUD
// ============================================================

import { Router, Request, Response } from 'express';
import pool from '../db';
import { requireAuth } from '../middleware/auth';

const router = Router();

// All dream routes require authentication
router.use(requireAuth);

// ── GET /api/dreams ──────────────────────────────────────────
// Returns the user's dream (one per user in MVP)
router.get('/', async (req: Request, res: Response) => {
  try {
    const result = await pool.query(
      'SELECT * FROM dreams WHERE user_id = $1',
      [req.user!.userId]
    );

    // Return null if no dream exists (matching Supabase behavior)
    res.json({ dream: result.rows[0] || null });
  } catch (err: any) {
    console.error('Get dream error:', err);
    res.status(500).json({ error: 'Failed to get dream' });
  }
});

// ── POST /api/dreams ─────────────────────────────────────────
router.post('/', async (req: Request, res: Response) => {
  try {
    const { title, description } = req.body;

    if (!title) {
      res.status(400).json({ error: 'Title is required' });
      return;
    }

    const result = await pool.query(
      `INSERT INTO dreams (user_id, title, description)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [req.user!.userId, title, description || null]
    );

    res.status(201).json({ dream: result.rows[0] });
  } catch (err: any) {
    // Handle unique constraint violation (user already has a dream)
    if (err.code === '23505') {
      res.status(409).json({ error: 'You already have a dream. Delete it first to create a new one.' });
      return;
    }
    console.error('Create dream error:', err);
    res.status(500).json({ error: 'Failed to create dream' });
  }
});

// ── DELETE /api/dreams/:id ───────────────────────────────────
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const result = await pool.query(
      'DELETE FROM dreams WHERE id = $1 AND user_id = $2 RETURNING id',
      [req.params.id, req.user!.userId]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Dream not found' });
      return;
    }

    res.json({ deleted: true });
  } catch (err: any) {
    console.error('Delete dream error:', err);
    res.status(500).json({ error: 'Failed to delete dream' });
  }
});

export default router;
