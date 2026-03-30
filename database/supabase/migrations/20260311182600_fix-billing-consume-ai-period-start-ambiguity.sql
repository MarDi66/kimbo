CREATE OR REPLACE FUNCTION public.billing_consume_ai(
  p_user_id UUID,
  p_action TEXT,
  p_credits INTEGER DEFAULT 1,
  p_requests INTEGER DEFAULT 1
)
RETURNS TABLE (
  allowed BOOLEAN,
  deny_reason TEXT,
  plan_id TEXT,
  period_start TIMESTAMPTZ,
  period_end TIMESTAMPTZ,
  credits_limit INTEGER,
  credits_used INTEGER,
  credits_remaining INTEGER,
  rpm_limit INTEGER,
  rpm_used INTEGER,
  rpm_remaining INTEGER,
  minute_reset_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
#variable_conflict use_column
DECLARE
  v_now TIMESTAMPTZ := NOW();
  v_bucket_start TIMESTAMPTZ := date_trunc('minute', NOW());
  v_plan_id TEXT := 'free';
  v_period_start TIMESTAMPTZ;
  v_period_end TIMESTAMPTZ;
  v_credits_limit INTEGER := 5;
  v_rpm_limit INTEGER := 2;
  v_credits_used INTEGER := 0;
  v_rpm_used INTEGER := 0;
BEGIN
  IF p_credits < 1 THEN
    RAISE EXCEPTION 'p_credits must be >= 1';
  END IF;

  IF p_requests < 1 THEN
    RAISE EXCEPTION 'p_requests must be >= 1';
  END IF;

  SELECT
    bs.current_period_start,
    bs.current_period_end
  INTO
    v_period_start,
    v_period_end
  FROM public.billing_subscriptions bs
  WHERE bs.user_id = p_user_id
    AND bs.status IN ('active', 'trialing')
    AND COALESCE(bs.current_period_end, v_now) > v_now
  ORDER BY bs.current_period_end DESC NULLS LAST
  LIMIT 1;

  IF FOUND THEN
    v_plan_id := 'pro';
    v_credits_limit := 60;
    v_rpm_limit := 10;
    v_period_start := COALESCE(v_period_start, date_trunc('month', v_now));
    v_period_end := COALESCE(v_period_end, v_period_start + INTERVAL '1 month');
  ELSE
    v_period_start := date_trunc('month', v_now);
    v_period_end := v_period_start + INTERVAL '1 month';
  END IF;

  IF v_period_end <= v_period_start THEN
    v_period_end := v_period_start + INTERVAL '1 month';
  END IF;

  INSERT INTO public.ai_usage_minute_buckets (user_id, bucket_start, request_count)
  VALUES (p_user_id, v_bucket_start, 0)
  ON CONFLICT (user_id, bucket_start) DO NOTHING;

  SELECT aumb.request_count
  INTO v_rpm_used
  FROM public.ai_usage_minute_buckets aumb
  WHERE aumb.user_id = p_user_id
    AND aumb.bucket_start = v_bucket_start
  FOR UPDATE;

  v_rpm_used := COALESCE(v_rpm_used, 0);

  IF v_rpm_used + p_requests > v_rpm_limit THEN
    RETURN QUERY
    SELECT
      FALSE,
      'rate_limited',
      v_plan_id,
      v_period_start,
      v_period_end,
      v_credits_limit,
      COALESCE(
        (
          SELECT aup.used_credits
          FROM public.ai_usage_periods aup
          WHERE aup.user_id = p_user_id
            AND aup.period_start = v_period_start
        ),
        0
      ),
      GREATEST(
        0,
        v_credits_limit - COALESCE(
          (
            SELECT aup.used_credits
            FROM public.ai_usage_periods aup
            WHERE aup.user_id = p_user_id
              AND aup.period_start = v_period_start
          ),
          0
        )
      ),
      v_rpm_limit,
      v_rpm_used,
      GREATEST(0, v_rpm_limit - v_rpm_used),
      v_bucket_start + INTERVAL '1 minute';
    RETURN;
  END IF;

  INSERT INTO public.ai_usage_periods (
    user_id,
    period_start,
    period_end,
    used_credits,
    input_tokens,
    output_tokens,
    total_tokens,
    updated_at
  )
  VALUES (
    p_user_id,
    v_period_start,
    v_period_end,
    0,
    0,
    0,
    0,
    v_now
  )
  ON CONFLICT (user_id, period_start) DO NOTHING;

  SELECT aup.used_credits
  INTO v_credits_used
  FROM public.ai_usage_periods aup
  WHERE aup.user_id = p_user_id
    AND aup.period_start = v_period_start
  FOR UPDATE;

  v_credits_used := COALESCE(v_credits_used, 0);

  IF v_credits_used + p_credits > v_credits_limit THEN
    RETURN QUERY
    SELECT
      FALSE,
      'quota_exceeded',
      v_plan_id,
      v_period_start,
      v_period_end,
      v_credits_limit,
      v_credits_used,
      GREATEST(0, v_credits_limit - v_credits_used),
      v_rpm_limit,
      v_rpm_used,
      GREATEST(0, v_rpm_limit - v_rpm_used),
      v_bucket_start + INTERVAL '1 minute';
    RETURN;
  END IF;

  UPDATE public.ai_usage_minute_buckets
  SET request_count = request_count + p_requests
  WHERE user_id = p_user_id
    AND bucket_start = v_bucket_start;

  UPDATE public.ai_usage_periods AS aup
  SET used_credits = aup.used_credits + p_credits,
      period_end = v_period_end,
      updated_at = v_now
  WHERE aup.user_id = p_user_id
    AND aup.period_start = v_period_start
  RETURNING aup.used_credits INTO v_credits_used;

  SELECT aumb.request_count
  INTO v_rpm_used
  FROM public.ai_usage_minute_buckets aumb
  WHERE aumb.user_id = p_user_id
    AND aumb.bucket_start = v_bucket_start;

  v_rpm_used := COALESCE(v_rpm_used, 0);

  RETURN QUERY
  SELECT
    TRUE,
    NULL::TEXT,
    v_plan_id,
    v_period_start,
    v_period_end,
    v_credits_limit,
    v_credits_used,
    GREATEST(0, v_credits_limit - v_credits_used),
    v_rpm_limit,
    v_rpm_used,
    GREATEST(0, v_rpm_limit - v_rpm_used),
    v_bucket_start + INTERVAL '1 minute';
END;
$$;
