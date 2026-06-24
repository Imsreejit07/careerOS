// ============================================================================
// Supabase generated-style types (hand-authored for our schema).
// Matches supabase/migrations/0001_init.sql
// ============================================================================

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Plan = "free" | "pro" | "lifetime";

export type AnalysisType =
  | "resume_analysis"
  | "job_match"
  | "resume_tailoring"
  | "cover_letter"
  | "interview_prep"
  | "linkedin";

export type ApplicationStatus =
  | "saved"
  | "applied"
  | "oa"
  | "interview"
  | "offer"
  | "rejected";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          plan: Plan;
          stripe_customer_id: string | null;
          stripe_subscription_id: string | null;
          lifetime_purchase_at: string | null;
          current_period_end: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          plan?: Plan;
        };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Insert"]> & {
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
          lifetime_purchase_at?: string | null;
          current_period_end?: string | null;
        };
        Relationships: [];
      };
      resumes: {
        Row: {
          id: string;
          user_id: string;
          storage_path: string;
          file_name: string;
          raw_text: string | null;
          file_size: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          storage_path: string;
          file_name: string;
          raw_text?: string | null;
          file_size?: number | null;
        };
        Update: Partial<{
          storage_path: string;
          file_name: string;
          raw_text: string | null;
          file_size: number | null;
        }>;
        Relationships: [];
      };
      analyses: {
        Row: {
          id: string;
          user_id: string;
          resume_id: string | null;
          type: AnalysisType;
          input_hash: string | null;
          result: Json;
          job_description: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          resume_id?: string | null;
          type: AnalysisType;
          input_hash?: string | null;
          result: Json;
          job_description?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["analyses"]["Insert"]>;
        Relationships: [];
      };
      applications: {
        Row: {
          id: string;
          user_id: string;
          company: string;
          role: string;
          status: ApplicationStatus;
          url: string | null;
          notes: string | null;
          applied_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          company: string;
          role: string;
          status?: ApplicationStatus;
          url?: string | null;
          notes?: string | null;
          applied_at?: string | null;
        };
        Update: Partial<{
          company: string;
          role: string;
          status: ApplicationStatus;
          url: string | null;
          notes: string | null;
          applied_at: string | null;
        }>;
        Relationships: [];
      };
      usage_events: {
        Row: {
          id: string;
          user_id: string;
          tool: AnalysisType;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          tool: AnalysisType;
        };
        Update: Partial<Database["public"]["Tables"]["usage_events"]["Insert"]>;
        Relationships: [];
      };
      analytics_events: {
        Row: {
          id: number;
          user_id: string | null;
          event: string;
          properties: Json;
          created_at: string;
        };
        Insert: {
          user_id?: string | null;
          event: string;
          properties?: Json;
        };
        Update: Partial<{
          event: string;
          properties: Json;
        }>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      check_usage_limit: {
        Args: { p_tool: AnalysisType };
        Returns: {
          allowed: boolean;
          used: number;
          monthly_limit: number;
          plan: Plan;
        };
      };
      get_dashboard_stats: {
        Args: Record<string, never>;
        Returns: {
          resumes_count: number;
          analyses_count: number;
          applications_count: number;
          applications_by_status: Json;
          weekly_analyses: number;
        };
      };
    };
    Enums: {
      plan_type: "free" | "pro" | "lifetime";
      analysis_type: AnalysisType;
      application_status: ApplicationStatus;
    };
  };
}
