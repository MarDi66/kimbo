-- Phase 2: add chapters + hybrid content blocks

ALTER TABLE public.videos
  ADD COLUMN IF NOT EXISTS chapters JSONB;

ALTER TABLE public.hybrid_pages
  ADD COLUMN IF NOT EXISTS summary TEXT,
  ADD COLUMN IF NOT EXISTS who_its_for TEXT,
  ADD COLUMN IF NOT EXISTS key_outcomes JSONB,
  ADD COLUMN IF NOT EXISTS time_required_minutes INTEGER,
  ADD COLUMN IF NOT EXISTS troubleshooting JSONB,
  ADD COLUMN IF NOT EXISTS final_checklist JSONB,
  ADD COLUMN IF NOT EXISTS faq JSONB;
