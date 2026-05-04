// ============================================================
// AI Service – Anthropic Claude API (Direct calls)
// ============================================================
// Handles all AI interactions: milestone generation & daily feedback.
// Calls the Anthropic Messages API directly via fetch.
// For MVP this runs client-side; move to backend for production.

const ANTHROPIC_API_KEY = process.env.EXPO_PUBLIC_ANTHROPIC_API_KEY;
const ANTHROPIC_API_URL = 'https://api.anthropic.com/v1/messages';
const MODEL = 'claude-sonnet-4-20250514';

interface AnthropicMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface AnthropicResponse {
  content: Array<{ type: string; text: string }>;
}

async function callClaude(
  systemPrompt: string,
  messages: AnthropicMessage[],
  maxTokens: number = 1024
): Promise<string> {
  if (!ANTHROPIC_API_KEY) {
    throw new Error(
      'Anthropic API key not configured. Set EXPO_PUBLIC_ANTHROPIC_API_KEY in .env'
    );
  }

  const response = await fetch(ANTHROPIC_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: maxTokens,
      system: systemPrompt,
      messages,
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Claude API error (${response.status}): ${errorBody}`);
  }

  const data: AnthropicResponse = await response.json();
  const textBlock = data.content.find((block) => block.type === 'text');
  if (!textBlock) {
    throw new Error('No text response from Claude');
  }
  return textBlock.text;
}

// ────────────────────────────────────────────────────────────
// Milestone Generation
// ────────────────────────────────────────────────────────────

const MILESTONE_SYSTEM_PROMPT = `You are an expert life coach and goal strategist who specializes in breaking dreams into addictive, achievable milestones that keep people motivated.

Your milestones must follow these strict rules:
1. SPECIFIC — Every milestone must be directly and uniquely tied to the user's exact dream. Never use generic steps like "research", "make a plan", or "define success".
2. ACTIONABLE — Start each milestone with a strong, concrete action verb (Build, Launch, Complete, Master, Record, Design, Ship, Secure, etc.)
3. PROGRESSIVE — Each milestone should feel like leveling up. The first should be an easy quick win, the last should feel like a major achievement.
4. MEASURABLE — The user must know exactly when they've completed it. No vague milestones.
5. REWARDING — Each completion should feel like a real win worth celebrating.
6. UNIQUE — No two milestones should overlap in scope, action, or intent.

Return ONLY a valid JSON array of exactly 6 strings. No numbering, no markdown, no explanations, no wrapping — just the raw JSON array.`;

export async function generateMilestonesWithAI(
  dreamTitle: string
): Promise<string[]> {
  const raw = await callClaude(
    MILESTONE_SYSTEM_PROMPT,
    [
      {
        role: 'user',
        content: `My dream is: "${dreamTitle}"\n\nGenerate 6 milestones that are completely specific to this dream and will keep me hooked on making progress.`,
      },
    ],
    512
  );

  // Parse — handle potential markdown wrapping just in case
  const cleaned = raw.trim().replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();

  try {
    const milestones: string[] = JSON.parse(cleaned);
    if (!Array.isArray(milestones) || milestones.length === 0) {
      throw new Error('Invalid milestones format');
    }
    return milestones;
  } catch (parseErr) {
    console.error('Failed to parse milestones from Claude:', raw);
    throw new Error('AI returned invalid milestone data. Please try again.');
  }
}

// ────────────────────────────────────────────────────────────
// Daily Feedback
// ────────────────────────────────────────────────────────────

const DAILY_FEEDBACK_SYSTEM_PROMPT = `You are a warm, encouraging personal coach inside the Fireplace app. The user is logging their daily progress toward a dream.

Respond with 1-2 sentences of genuine, specific encouragement that references what they actually did. Be personal, not generic. Use a warm but energizing tone. You may use one emoji max.`;

export async function generateDailyFeedbackWithAI(
  dreamTitle: string,
  entryText: string
): Promise<string> {
  const response = await callClaude(
    DAILY_FEEDBACK_SYSTEM_PROMPT,
    [
      {
        role: 'user',
        content: `I'm working toward: "${dreamTitle}"\nToday I did: "${entryText}"`,
      },
    ],
    150
  );

  return response.trim();
}
