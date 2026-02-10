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
      billing_customers: {
        Row: {
          user_id: string;
          stripe_customer_id: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          stripe_customer_id: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          stripe_customer_id?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      billing_subscriptions: {
        Row: {
          id: string;
          user_id: string;
          stripe_subscription_id: string;
          stripe_price_id: string;
          status: string;
          current_period_start: string | null;
          current_period_end: string | null;
          cancel_at_period_end: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          stripe_subscription_id: string;
          stripe_price_id: string;
          status: string;
          current_period_start?: string | null;
          current_period_end?: string | null;
          cancel_at_period_end?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          stripe_subscription_id?: string;
          stripe_price_id?: string;
          status?: string;
          current_period_start?: string | null;
          current_period_end?: string | null;
          cancel_at_period_end?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      billing_webhook_events: {
        Row: {
          event_id: string;
          event_type: string;
          processed_at: string;
        };
        Insert: {
          event_id: string;
          event_type: string;
          processed_at?: string;
        };
        Update: {
          event_id?: string;
          event_type?: string;
          processed_at?: string;
        };
      };
      ai_usage_periods: {
        Row: {
          user_id: string;
          period_start: string;
          period_end: string;
          used_credits: number;
          input_tokens: number;
          output_tokens: number;
          total_tokens: number;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          period_start: string;
          period_end: string;
          used_credits?: number;
          input_tokens?: number;
          output_tokens?: number;
          total_tokens?: number;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          period_start?: string;
          period_end?: string;
          used_credits?: number;
          input_tokens?: number;
          output_tokens?: number;
          total_tokens?: number;
          updated_at?: string;
        };
      };
      ai_usage_minute_buckets: {
        Row: {
          user_id: string;
          bucket_start: string;
          request_count: number;
        };
        Insert: {
          user_id: string;
          bucket_start: string;
          request_count?: number;
        };
        Update: {
          user_id?: string;
          bucket_start?: string;
          request_count?: number;
        };
      };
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
          youtube_url: string | null;
          youtube_id: string | null;
          video_provider: "youtube" | "api_video";
          api_video_id: string | null;
          api_video_status: string | null;
          api_video_player_url: string | null;
          api_video_mp4_url: string | null;
          api_video_hls_url: string | null;
          api_video_language: string | null;
          title: string;
          slug: string;
          description: string | null;
          transcript: string | null;
          chapters: Json | null;
          thumbnail_url: string | null;
          published_at: string | null;
          duration_seconds: number | null;
          target_question: string;
          captions_status: "unknown" | "available" | "unavailable";
          status: "draft" | "published" | "archived";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          youtube_url?: string | null;
          youtube_id?: string | null;
          video_provider?: "youtube" | "api_video";
          api_video_id?: string | null;
          api_video_status?: string | null;
          api_video_player_url?: string | null;
          api_video_mp4_url?: string | null;
          api_video_hls_url?: string | null;
          api_video_language?: string | null;
          title: string;
          slug: string;
          description?: string | null;
          transcript?: string | null;
          chapters?: Json | null;
          thumbnail_url?: string | null;
          published_at?: string | null;
          duration_seconds?: number | null;
          target_question: string;
          captions_status?: "unknown" | "available" | "unavailable";
          status?: "draft" | "published" | "archived";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          youtube_url?: string | null;
          youtube_id?: string | null;
          video_provider?: "youtube" | "api_video";
          api_video_id?: string | null;
          api_video_status?: string | null;
          api_video_player_url?: string | null;
          api_video_mp4_url?: string | null;
          api_video_hls_url?: string | null;
          api_video_language?: string | null;
          title?: string;
          slug?: string;
          description?: string | null;
          transcript?: string | null;
          chapters?: Json | null;
          thumbnail_url?: string | null;
          published_at?: string | null;
          duration_seconds?: number | null;
          target_question?: string;
          captions_status?: "unknown" | "available" | "unavailable";
          status?: "draft" | "published" | "archived";
          created_at?: string;
          updated_at?: string;
        };
      };
      youtube_accounts: {
        Row: {
          id: string;
          user_id: string;
          google_subject: string;
          channel_id: string | null;
          channel_title: string | null;
          refresh_token: string;
          access_token: string | null;
          access_token_expires_at: string | null;
          scopes: string[];
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          google_subject: string;
          channel_id?: string | null;
          channel_title?: string | null;
          refresh_token: string;
          access_token?: string | null;
          access_token_expires_at?: string | null;
          scopes?: string[];
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          google_subject?: string;
          channel_id?: string | null;
          channel_title?: string | null;
          refresh_token?: string;
          access_token?: string | null;
          access_token_expires_at?: string | null;
          scopes?: string[];
          created_at?: string;
          updated_at?: string;
        };
      };
      hybrid_pages: {
        Row: {
          id: string;
          video_id: string;
          sections: Json;
          introduction: string | null;
          summary: string | null;
          who_its_for: string | null;
          key_takeaways: Json | null;
          key_outcomes: Json | null;
          tools_mentioned: Json | null;
          steps: Json | null;
          constraints: Json | null;
          time_required_minutes: number | null;
          troubleshooting: Json | null;
          final_checklist: Json | null;
          faq: Json | null;
          schema_data: Json | null;
          meta_title: string | null;
          meta_description: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          video_id: string;
          sections?: Json;
          introduction?: string | null;
          summary?: string | null;
          who_its_for?: string | null;
          key_takeaways?: Json | null;
          key_outcomes?: Json | null;
          tools_mentioned?: Json | null;
          steps?: Json | null;
          constraints?: Json | null;
          time_required_minutes?: number | null;
          troubleshooting?: Json | null;
          final_checklist?: Json | null;
          faq?: Json | null;
          schema_data?: Json | null;
          meta_title?: string | null;
          meta_description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          video_id?: string;
          sections?: Json;
          introduction?: string | null;
          summary?: string | null;
          who_its_for?: string | null;
          key_takeaways?: Json | null;
          key_outcomes?: Json | null;
          tools_mentioned?: Json | null;
          steps?: Json | null;
          constraints?: Json | null;
          time_required_minutes?: number | null;
          troubleshooting?: Json | null;
          final_checklist?: Json | null;
          faq?: Json | null;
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
export type BillingSubscription =
  Database["public"]["Tables"]["billing_subscriptions"]["Row"];
