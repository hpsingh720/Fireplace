// ============================================================
// Express Server – Entry Point
// ============================================================

import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';

import authRoutes from './routes/auth';
import dreamsRoutes from './routes/dreams';
import milestonesRoutes from './routes/milestones';
import logsRoutes from './routes/logs';
import fireRoutes from './routes/fire';
import dailyEntriesRoutes from './routes/dailyEntries';
import aiRoutes from './routes/ai';

const app = express();
const PORT = process.env.PORT || 3001;

// ── Middleware ────────────────────────────────────────────────
app.use(cors());
app.use(express.json());

// ── Health check ─────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ── Routes ───────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/dreams', dreamsRoutes);
app.use('/api/milestones', milestonesRoutes);
app.use('/api/logs', logsRoutes);
app.use('/api/fire', fireRoutes);
app.use('/api/daily-entries', dailyEntriesRoutes);
app.use('/api/ai', aiRoutes);

// ── Global error handler ────────────────────────────────────
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('🔥 Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// ── Start ────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`🔥 Fireplace API running on port ${PORT}`);
});

export default app;
