-- ============================================================
-- Database Functions (atomic operations)
-- ============================================================

-- Complete a milestone + grant a log (atomic)
CREATE OR REPLACE FUNCTION public.complete_milestone(p_milestone_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_dream_id UUID;
  v_user_id UUID;
BEGIN
  -- Get dream_id and verify ownership
  SELECT m.dream_id, d.user_id
  INTO v_dream_id, v_user_id
  FROM public.milestones m
  JOIN public.dreams d ON d.id = m.dream_id
  WHERE m.id = p_milestone_id AND d.user_id = auth.uid();

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Milestone not found or access denied';
  END IF;

  -- Mark milestone as completed
  UPDATE public.milestones
  SET completed = true, completed_at = now()
  WHERE id = p_milestone_id AND completed = false;

  -- Grant a log
  INSERT INTO public.logs (user_id, used, created_at)
  VALUES (v_user_id, false, now());
END;
$$;

-- Add a log to fire (atomic)
CREATE OR REPLACE FUNCTION public.add_log_to_fire(p_log_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_id UUID;
BEGIN
  -- Mark log as used and get user_id
  UPDATE public.logs
  SET used = true
  WHERE id = p_log_id AND used = false AND user_id = auth.uid()
  RETURNING user_id INTO v_user_id;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Log not found, already used, or access denied';
  END IF;

  -- Upsert fire state
  INSERT INTO public.fire_state (user_id, intensity, last_updated)
  VALUES (v_user_id, 1, now())
  ON CONFLICT (user_id)
  DO UPDATE SET
    intensity = public.fire_state.intensity + 1,
    last_updated = now();
END;
$$;
