-- ============================================================
-- Fireplace App – Initial Schema
-- ============================================================

-- Dreams (one per user in MVP)
CREATE TABLE IF NOT EXISTS public.dreams (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id     UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title       TEXT NOT NULL,
  description TEXT,
  created_at  TIMESTAMPTZ DEFAULT now(),
  UNIQUE (user_id)
);

-- Milestones
CREATE TABLE IF NOT EXISTS public.milestones (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  dream_id    UUID REFERENCES public.dreams(id) ON DELETE CASCADE NOT NULL,
  title       TEXT NOT NULL,
  "order"     INT NOT NULL,
  completed   BOOLEAN DEFAULT false,
  completed_at TIMESTAMPTZ,
  created_at  TIMESTAMPTZ DEFAULT now()
);

-- Logs (reward currency)
CREATE TABLE IF NOT EXISTS public.logs (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id     UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  used        BOOLEAN DEFAULT false,
  created_at  TIMESTAMPTZ DEFAULT now()
);

-- Fire state (one per user)
CREATE TABLE IF NOT EXISTS public.fire_state (
  user_id      UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  intensity    INT DEFAULT 0,
  last_updated TIMESTAMPTZ DEFAULT now()
);

-- Daily entries
CREATE TABLE IF NOT EXISTS public.daily_entries (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id     UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  entry_text  TEXT NOT NULL,
  ai_response TEXT,
  created_at  TIMESTAMPTZ DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_milestones_dream_id ON public.milestones(dream_id);
CREATE INDEX IF NOT EXISTS idx_logs_user_id ON public.logs(user_id);
CREATE INDEX IF NOT EXISTS idx_daily_entries_user_id ON public.daily_entries(user_id);
