import type { Database as GeneratedDatabase } from "@/types/database";

type TableWithRelationships<TTable> = TTable extends {
  Row: infer Row;
  Insert: infer Insert;
  Update: infer Update;
}
  ? {
      Row: Row;
      Insert: Insert;
      Update: Update;
      Relationships: [];
    }
  : never;

type TablesWithRelationships<TTables> = {
  [K in keyof TTables]: TableWithRelationships<TTables[K]>;
};

type BillingGetAiQuotaRow = {
  plan_id: string;
  period_start: string;
  period_end: string;
  credits_limit: number;
  credits_used: number;
  credits_remaining: number;
  rpm_limit: number;
  rpm_used: number;
  rpm_remaining: number;
  minute_reset_at: string;
};

type BillingConsumeAiRow = BillingGetAiQuotaRow & {
  allowed: boolean;
  deny_reason: string | null;
};

export type SupabaseDatabase = Omit<GeneratedDatabase, "public"> & {
  public: {
    Tables: TablesWithRelationships<GeneratedDatabase["public"]["Tables"]>;
    Views: Record<string, never>;
    Functions: {
      billing_get_ai_quota: {
        Args: {
          p_user_id: string;
        };
        Returns: BillingGetAiQuotaRow[];
      };
      billing_consume_ai: {
        Args: {
          p_user_id: string;
          p_action: string;
          p_credits?: number;
          p_requests?: number;
        };
        Returns: BillingConsumeAiRow[];
      };
      billing_add_ai_tokens: {
        Args: {
          p_user_id: string;
          p_period_start: string;
          p_input_tokens?: number;
          p_output_tokens?: number;
          p_total_tokens?: number;
        };
        Returns: undefined;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
