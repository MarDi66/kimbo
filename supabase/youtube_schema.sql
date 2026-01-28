-- YouTube integration schema (idempotent)
-- Run this in your Supabase SQL editor.

-- Add captions status to videos
ALTER TABLE public.videos
  ADD COLUMN IF NOT EXISTS captions_status TEXT NOT NULL DEFAULT 'unknown';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'videos_captions_status_check'
  ) THEN
    ALTER TABLE public.videos
      ADD CONSTRAINT videos_captions_status_check
      CHECK (captions_status IN ('unknown', 'available', 'unavailable'));
  END IF;
END $$;

-- YouTube accounts (OAuth)
CREATE TABLE IF NOT EXISTS public.youtube_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL UNIQUE,
  google_subject TEXT NOT NULL UNIQUE,
  channel_id TEXT,
  channel_title TEXT,
  refresh_token TEXT NOT NULL,
  access_token TEXT,
  access_token_expires_at TIMESTAMPTZ,
  scopes TEXT[] NOT NULL DEFAULT '{}'::TEXT[],
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.youtube_accounts ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'youtube_accounts'
      AND policyname = 'Users can view their youtube connection'
  ) THEN
    CREATE POLICY "Users can view their youtube connection" ON public.youtube_accounts
      FOR SELECT USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'youtube_accounts'
      AND policyname = 'Users can insert their youtube connection'
  ) THEN
    CREATE POLICY "Users can insert their youtube connection" ON public.youtube_accounts
      FOR INSERT WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'youtube_accounts'
      AND policyname = 'Users can update their youtube connection'
  ) THEN
    CREATE POLICY "Users can update their youtube connection" ON public.youtube_accounts
      FOR UPDATE USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'youtube_accounts'
      AND policyname = 'Users can delete their youtube connection'
  ) THEN
    CREATE POLICY "Users can delete their youtube connection" ON public.youtube_accounts
      FOR DELETE USING (auth.uid() = user_id);
  END IF;
END $$;

REVOKE ALL ON public.youtube_accounts FROM anon, authenticated;
GRANT SELECT (
  id,
  user_id,
  google_subject,
  channel_id,
  channel_title,
  scopes,
  created_at,
  updated_at
) ON public.youtube_accounts TO authenticated;
GRANT DELETE ON public.youtube_accounts TO authenticated;

CREATE UNIQUE INDEX IF NOT EXISTS uniq_videos_user_youtube_id
  ON public.videos(user_id, youtube_id)
  WHERE youtube_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_youtube_accounts_user_id
  ON public.youtube_accounts(user_id);
CREATE INDEX IF NOT EXISTS idx_youtube_accounts_google_subject
  ON public.youtube_accounts(google_subject);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_trigger
    WHERE tgname = 'update_youtube_accounts_updated_at'
  ) THEN
    CREATE TRIGGER update_youtube_accounts_updated_at
      BEFORE UPDATE ON public.youtube_accounts
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;
