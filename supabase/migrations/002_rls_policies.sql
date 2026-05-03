-- ============================================================
-- Row Level Security Policies
-- ============================================================

-- Dreams
ALTER TABLE public.dreams ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own dreams"
  ON public.dreams FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Milestones (via dream ownership)
ALTER TABLE public.milestones ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view milestones for their dreams"
  ON public.milestones FOR SELECT
  USING (dream_id IN (SELECT id FROM public.dreams WHERE user_id = auth.uid()));
CREATE POLICY "Users can insert milestones for their dreams"
  ON public.milestones FOR INSERT
  WITH CHECK (dream_id IN (SELECT id FROM public.dreams WHERE user_id = auth.uid()));
CREATE POLICY "Users can update milestones for their dreams"
  ON public.milestones FOR UPDATE
  USING (dream_id IN (SELECT id FROM public.dreams WHERE user_id = auth.uid()));
CREATE POLICY "Users can delete milestones for their dreams"
  ON public.milestones FOR DELETE
  USING (dream_id IN (SELECT id FROM public.dreams WHERE user_id = auth.uid()));

-- Logs
ALTER TABLE public.logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own logs"
  ON public.logs FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Fire state
ALTER TABLE public.fire_state ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own fire state"
  ON public.fire_state FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Daily entries
ALTER TABLE public.daily_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own daily entries"
  ON public.daily_entries FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
