-- Fix missing video provider columns for video sitemap

ALTER TABLE public.videos
  ADD COLUMN IF NOT EXISTS video_provider TEXT DEFAULT 'youtube';

ALTER TABLE public.videos
  ADD COLUMN IF NOT EXISTS youtube_id TEXT,
  ADD COLUMN IF NOT EXISTS youtube_url TEXT,
  ADD COLUMN IF NOT EXISTS api_video_id TEXT,
  ADD COLUMN IF NOT EXISTS api_video_status TEXT,
  ADD COLUMN IF NOT EXISTS api_video_player_url TEXT,
  ADD COLUMN IF NOT EXISTS api_video_mp4_url TEXT,
  ADD COLUMN IF NOT EXISTS api_video_hls_url TEXT,
  ADD COLUMN IF NOT EXISTS api_video_language TEXT,
  ADD COLUMN IF NOT EXISTS captions_status TEXT DEFAULT 'unknown';
