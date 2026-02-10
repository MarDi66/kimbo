-- Billing + subscriptions + AI usage quotas

CREATE TABLE IF NOT EXISTS public.billing_customers (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  stripe_customer_id TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.billing_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  stripe_subscription_id TEXT UNIQUE NOT NULL,
  stripe_price_id TEXT NOT NULL,
  status TEXT NOT NULL,
  current_period_start TIMESTAMPTZ,
  current_period_end TIMESTAMPTZ,
  cancel_at_period_end BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.billing_webhook_events (
  event_id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.ai_usage_periods (
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  period_start TIMESTAMPTZ NOT NULL,
  period_end TIMESTAMPTZ NOT NULL,
  used_credits INTEGER NOT NULL DEFAULT 0,
  input_tokens INTEGER NOT NULL DEFAULT 0,
  output_tokens INTEGER NOT NULL DEFAULT 0,
  total_tokens INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, period_start)
);

CREATE TABLE IF NOT EXISTS public.ai_usage_minute_buckets (
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  bucket_start TIMESTAMPTZ NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, bucket_start)
);

CREATE INDEX IF NOT EXISTS idx_billing_subscriptions_user_status_period
  ON public.billing_subscriptions(user_id, status, current_period_end DESC);

ALTER TABLE public.billing_customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.billing_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_usage_periods ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'billing_customers'
      AND policyname = 'Users can view own billing customer'
  ) THEN
    CREATE POLICY "Users can view own billing customer"
      ON public.billing_customers
      FOR SELECT
      USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'billing_subscriptions'
      AND policyname = 'Users can view own billing subscription'
  ) THEN
    CREATE POLICY "Users can view own billing subscription"
      ON public.billing_subscriptions
      FOR SELECT
      USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'ai_usage_periods'
      AND policyname = 'Users can view own ai usage'
  ) THEN
    CREATE POLICY "Users can view own ai usage"
      ON public.ai_usage_periods
      FOR SELECT
      USING (auth.uid() = user_id);
  END IF;
END $$;

REVOKE ALL ON public.billing_customers FROM anon, authenticated;
REVOKE ALL ON public.billing_subscriptions FROM anon, authenticated;
REVOKE ALL ON public.ai_usage_periods FROM anon, authenticated;
REVOKE ALL ON public.billing_webhook_events FROM anon, authenticated;
REVOKE ALL ON public.ai_usage_minute_buckets FROM anon, authenticated;

GRANT SELECT ON public.billing_customers TO authenticated;
GRANT SELECT ON public.billing_subscriptions TO authenticated;
GRANT SELECT ON public.ai_usage_periods TO authenticated;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_trigger
    WHERE tgname = 'update_billing_customers_updated_at'
  ) THEN
    CREATE TRIGGER update_billing_customers_updated_at
      BEFORE UPDATE ON public.billing_customers
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_trigger
    WHERE tgname = 'update_billing_subscriptions_updated_at'
  ) THEN
    CREATE TRIGGER update_billing_subscriptions_updated_at
      BEFORE UPDATE ON public.billing_subscriptions
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.billing_get_ai_quota(p_user_id UUID)
RETURNS TABLE (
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

  SELECT aup.used_credits
  INTO v_credits_used
  FROM public.ai_usage_periods aup
  WHERE aup.user_id = p_user_id
    AND aup.period_start = v_period_start;

  SELECT aumb.request_count
  INTO v_rpm_used
  FROM public.ai_usage_minute_buckets aumb
  WHERE aumb.user_id = p_user_id
    AND aumb.bucket_start = v_bucket_start;

  v_credits_used := COALESCE(v_credits_used, 0);
  v_rpm_used := COALESCE(v_rpm_used, 0);

  RETURN QUERY
  SELECT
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

  UPDATE public.ai_usage_periods
  SET used_credits = used_credits + p_credits,
      period_end = v_period_end,
      updated_at = v_now
  WHERE user_id = p_user_id
    AND period_start = v_period_start
  RETURNING used_credits INTO v_credits_used;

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

CREATE OR REPLACE FUNCTION public.billing_add_ai_tokens(
  p_user_id UUID,
  p_period_start TIMESTAMPTZ,
  p_input_tokens INTEGER DEFAULT 0,
  p_output_tokens INTEGER DEFAULT 0,
  p_total_tokens INTEGER DEFAULT 0
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_period_end TIMESTAMPTZ;
BEGIN
  IF p_period_start IS NULL THEN
    RAISE EXCEPTION 'p_period_start is required';
  END IF;

  SELECT aup.period_end
  INTO v_period_end
  FROM public.ai_usage_periods aup
  WHERE aup.user_id = p_user_id
    AND aup.period_start = p_period_start;

  v_period_end := COALESCE(v_period_end, p_period_start + INTERVAL '1 month');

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
    p_period_start,
    v_period_end,
    0,
    GREATEST(0, COALESCE(p_input_tokens, 0)),
    GREATEST(0, COALESCE(p_output_tokens, 0)),
    GREATEST(0, COALESCE(p_total_tokens, 0)),
    NOW()
  )
  ON CONFLICT (user_id, period_start)
  DO UPDATE SET
    input_tokens = public.ai_usage_periods.input_tokens + GREATEST(0, COALESCE(p_input_tokens, 0)),
    output_tokens = public.ai_usage_periods.output_tokens + GREATEST(0, COALESCE(p_output_tokens, 0)),
    total_tokens = public.ai_usage_periods.total_tokens + GREATEST(0, COALESCE(p_total_tokens, 0)),
    updated_at = NOW();
END;
$$;

REVOKE ALL ON FUNCTION public.billing_get_ai_quota(UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.billing_consume_ai(UUID, TEXT, INTEGER, INTEGER) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.billing_add_ai_tokens(UUID, TIMESTAMPTZ, INTEGER, INTEGER, INTEGER) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.billing_get_ai_quota(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.billing_consume_ai(UUID, TEXT, INTEGER, INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION public.billing_add_ai_tokens(UUID, TIMESTAMPTZ, INTEGER, INTEGER, INTEGER) TO service_role;
