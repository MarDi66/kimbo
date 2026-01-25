export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          username: string;
          display_name: string | null;
          bio: string | null;
          avatar_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          username: string;
          display_name?: string | null;
          bio?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          username?: string;
          display_name?: string | null;
          bio?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      videos: {
        Row: {
          id: string;
          user_id: string;
          youtube_url: string;
          youtube_id: string;
          title: string;
          slug: string;
          description: string | null;
          transcript: string | null;
          thumbnail_url: string | null;
          published_at: string | null;
          duration_seconds: number | null;
          target_question: string;
          status: "draft" | "published" | "archived";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          youtube_url: string;
          youtube_id: string;
          title: string;
          slug: string;
          description?: string | null;
          transcript?: string | null;
          thumbnail_url?: string | null;
          published_at?: string | null;
          duration_seconds?: number | null;
          target_question: string;
          status?: "draft" | "published" | "archived";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          youtube_url?: string;
          youtube_id?: string;
          title?: string;
          slug?: string;
          description?: string | null;
          transcript?: string | null;
          thumbnail_url?: string | null;
          published_at?: string | null;
          duration_seconds?: number | null;
          target_question?: string;
          status?: "draft" | "published" | "archived";
          created_at?: string;
          updated_at?: string;
        };
      };
      hybrid_pages: {
        Row: {
          id: string;
          video_id: string;
          introduction: string | null;
          key_takeaways: Json | null;
          tools_mentioned: Json | null;
          steps: Json | null;
          constraints: Json | null;
          schema_data: Json | null;
          meta_title: string | null;
          meta_description: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          video_id: string;
          introduction?: string | null;
          key_takeaways?: Json | null;
          tools_mentioned?: Json | null;
          steps?: Json | null;
          constraints?: Json | null;
          schema_data?: Json | null;
          meta_title?: string | null;
          meta_description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          video_id?: string;
          introduction?: string | null;
          key_takeaways?: Json | null;
          tools_mentioned?: Json | null;
          steps?: Json | null;
          constraints?: Json | null;
          schema_data?: Json | null;
          meta_title?: string | null;
          meta_description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      crawler_logs: {
        Row: {
          id: string;
          video_id: string | null;
          user_agent: string;
          bot_name: string | null;
          ip_address: string | null;
          path: string;
          timestamp: string;
        };
        Insert: {
          id?: string;
          video_id?: string | null;
          user_agent: string;
          bot_name?: string | null;
          ip_address?: string | null;
          path: string;
          timestamp?: string;
        };
        Update: {
          id?: string;
          video_id?: string | null;
          user_agent?: string;
          bot_name?: string | null;
          ip_address?: string | null;
          path?: string;
          timestamp?: string;
        };
      };
    };
  };
};

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Video = Database["public"]["Tables"]["videos"]["Row"];
export type HybridPage = Database["public"]["Tables"]["hybrid_pages"]["Row"];
export type CrawlerLog = Database["public"]["Tables"]["crawler_logs"]["Row"];
