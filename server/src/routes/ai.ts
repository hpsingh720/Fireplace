// ============================================================
// AI Routes – Claude API (moved from client-side)
// ============================================================
// All AI calls now go through the server so the API key
// is never exposed in the mobile app bundle.

import { Router, Request, Response } from 'express';
import pool from '../db';
import { requireAuth } from '../middleware/auth';

const router = Router();
router.use(requireAuth);

const ANTHROPIC_API_URL = 'https://api.anthropic.com/v1/messages';
const MODEL = 'claude-sonnet-4-20250514';

// ── Shared: call Claude ──────────────────────────────────────
async function callClaude(
  systemPrompt: string,
  userMessage: string,
  maxTokens: number = 1024
): Promise<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error('ANTHROPIC_API_KEY not configured');
  }

  const response = await fetch(ANTHROPIC_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: maxTokens,
      system: systemPrompt,
      messages: [{ role: 'user', content: userMessage }],
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Claude API error (${response.status}): ${errorBody}`);
  }

  const data = await response.json();
  const textBlock = data.content?.find((block: any) => block.type === 'text');
  if (!textBlock) {
    throw new Error('No text response from Claude');
  }
  return textBlock.text;
}

// ── POST /api/ai/milestones ──────────────────────────────────
// Generate milestones for a dream and insert them into DB
router.post('/milestones', async (req: Request, res: Response) => {
  try {
    const { dream_id, dream_title } = req.body;

    if (!dream_id || !dream_title) {
      res.status(400).json({ error: 'dream_id and dream_title are required' });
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

    const systemPrompt = `You are an expert life coach and goal strategist who specializes in breaking dreams into addictive, achievable milestones that keep people motivated.

Your milestones must follow these strict rules:
1. SPECIFIC — Every milestone must be directly and uniquely tied to the user's exact dream. Never use generic steps like "research", "make a plan", or "define success".
2. ACTIONABLE — Start each milestone with a strong, concrete action verb (Build, Launch, Complete, Master, Record, Design, Ship, Secure, etc.)
3. PROGRESSIVE — Each milestone should feel like leveling up. The first should be an easy quick win, the last should feel like a major achievement.
4. MEASURABLE — The user must know exactly when they've completed it. No vague milestones.
5. REWARDING — Each completion should feel like a real win worth celebrating.
6. UNIQUE — No two milestones should overlap in scope, action, or intent.

Return ONLY a valid JSON array of exactly 6 strings. No numbering, no markdown, no explanations, no wrapping — just the raw JSON array.`;

    const raw = await callClaude(
      systemPrompt,
      `My dream is: "${dream_title}"\n\nGenerate 6 milestones that are completely specific to this dream and will keep me hooked on making progress.`,
      512
    );

    // Parse — handle potential markdown wrapping
    const cleaned = raw
      .trim()
      .replace(/^```json\s*/i, '')
      .replace(/```\s*$/i, '')
      .trim();

    let milestoneTitles: string[];
    try {
      milestoneTitles = JSON.parse(cleaned);
      if (!Array.isArray(milestoneTitles) || milestoneTitles.length === 0) {
        throw new Error('Invalid milestones format');
      }
    } catch (parseErr) {
      console.error('Failed to parse milestones from Claude:', raw);
      res.status(500).json({ error: 'AI returned invalid milestone data. Please try again.' });
      return;
    }

    // Insert milestones into DB
    const milestones = milestoneTitles.map((title, index) => ({
      dream_id,
      title,
      order: index + 1,
      completed: false,
    }));

    const insertValues = milestones
      .map(
        (m, i) =>
          `($${i * 4 + 1}, $${i * 4 + 2}, $${i * 4 + 3}, $${i * 4 + 4})`
      )
      .join(', ');

    const insertParams = milestones.flatMap((m) => [
      m.dream_id,
      m.title,
      m.order,
      m.completed,
    ]);

    const result = await pool.query(
      `INSERT INTO milestones (dream_id, title, "order", completed)
       VALUES ${insertValues}
       RETURNING *`,
      insertParams
    );

    res.status(201).json({ milestones: result.rows });
  } catch (err: any) {
    console.error('Generate milestones error:', err);
    res.status(500).json({ error: err.message || 'Failed to generate milestones' });
  }
});

// ── POST /api/ai/feedback ────────────────────────────────────
// Generate daily feedback for an entry
router.post('/feedback', async (req: Request, res: Response) => {
  try {
    const { dream_title, entry_text } = req.body;

    if (!dream_title || !entry_text) {
      res.status(400).json({ error: 'dream_title and entry_text are required' });
      return;
    }

    const systemPrompt = `You are a warm, encouraging personal coach inside the Fireplace app. The user is logging their daily progress toward a dream.

Respond with 1-2 sentences of genuine, specific encouragement that references what they actually did. Be personal, not generic. Use a warm but energizing tone. You may use one emoji max.`;

    const aiResponse = await callClaude(
      systemPrompt,
      `I'm working toward: "${dream_title}"\nToday I did: "${entry_text}"`,
      150
    );

    res.json({ ai_response: aiResponse.trim() });
  } catch (err: any) {
    console.error('Generate feedback error:', err);
    // Return a fallback response instead of failing
    res.json({
      ai_response: "Great progress! Every step forward counts. Keep going! 🔥",
    });
  }
});

export default router;
