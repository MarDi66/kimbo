-- Kimbo Database Schema
-- Run this in your Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Profiles table (extends auth.users)
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE NOT NULL,
  display_name TEXT,
  bio TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Videos table (core content)
CREATE TABLE public.videos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  youtube_url TEXT,
  youtube_id TEXT,
  video_provider TEXT DEFAULT 'youtube' CHECK (video_provider IN ('youtube', 'api_video')),
  api_video_id TEXT,
  api_video_status TEXT,
  api_video_player_url TEXT,
  api_video_mp4_url TEXT,
  api_video_hls_url TEXT,
  api_video_language TEXT,
  title TEXT NOT NULL,
  slug TEXT NOT NULL,
  description TEXT,
  transcript TEXT,
  thumbnail_url TEXT,
  published_at TIMESTAMPTZ,
  duration_seconds INTEGER,
  target_question TEXT NOT NULL,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, slug)
);

-- Hybrid pages table (generated content)
CREATE TABLE public.hybrid_pages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id UUID REFERENCES public.videos(id) ON DELETE CASCADE UNIQUE NOT NULL,
  introduction TEXT,
  key_takeaways JSONB,
  tools_mentioned JSONB,
  steps JSONB,
  constraints JSONB,
  schema_data JSONB,
  meta_title TEXT,
  meta_description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Crawler logs table (for analytics)
CREATE TABLE public.crawler_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id UUID REFERENCES public.videos(id) ON DELETE CASCADE,
  user_agent TEXT NOT NULL,
  bot_name TEXT,
  ip_address TEXT,
  path TEXT NOT NULL,
  timestamp TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hybrid_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crawler_logs ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Public profiles are viewable by everyone" ON public.profiles
  FOR SELECT USING (true);

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Videos policies
CREATE POLICY "Published videos are viewable by everyone" ON public.videos
  FOR SELECT USING (status = 'published' OR auth.uid() = user_id);

CREATE POLICY "Users can insert own videos" ON public.videos
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own videos" ON public.videos
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own videos" ON public.videos
  FOR DELETE USING (auth.uid() = user_id);

-- Hybrid pages policies
CREATE POLICY "Hybrid pages viewable with published video" ON public.hybrid_pages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.videos
      WHERE videos.id = hybrid_pages.video_id
      AND (videos.status = 'published' OR auth.uid() = videos.user_id)
    )
  );

CREATE POLICY "Users can manage own hybrid pages" ON public.hybrid_pages
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.videos
      WHERE videos.id = hybrid_pages.video_id
      AND auth.uid() = videos.user_id
    )
  );

-- Crawler logs policies (insert only, no auth required)
CREATE POLICY "Anyone can insert crawler logs" ON public.crawler_logs
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Users can view own crawler logs" ON public.crawler_logs
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.videos
      WHERE videos.id = crawler_logs.video_id
      AND auth.uid() = videos.user_id
    )
  );

-- Indexes for performance
CREATE INDEX idx_videos_user_id ON public.videos(user_id);
CREATE INDEX idx_videos_slug ON public.videos(slug);
CREATE INDEX idx_videos_status ON public.videos(status);
CREATE INDEX idx_videos_youtube_id ON public.videos(youtube_id);
CREATE INDEX idx_videos_api_video_id ON public.videos(api_video_id);
CREATE INDEX idx_hybrid_pages_video_id ON public.hybrid_pages(video_id);
CREATE INDEX idx_crawler_logs_video_id ON public.crawler_logs(video_id);
CREATE INDEX idx_crawler_logs_timestamp ON public.crawler_logs(timestamp);
CREATE INDEX idx_crawler_logs_bot_name ON public.crawler_logs(bot_name);
CREATE INDEX idx_profiles_username ON public.profiles(username);

-- Updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at triggers
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_videos_updated_at
  BEFORE UPDATE ON public.videos
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_hybrid_pages_updated_at
  BEFORE UPDATE ON public.hybrid_pages
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to handle new user signup (auto-create profile)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, username, display_name)
  VALUES (
    NEW.id,
    LOWER(REPLACE(COALESCE(NEW.raw_user_meta_data->>'username', SPLIT_PART(NEW.email, '@', 1)), ' ', '-')),
    COALESCE(NEW.raw_user_meta_data->>'display_name', SPLIT_PART(NEW.email, '@', 1))
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to auto-create profile on signup
CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
