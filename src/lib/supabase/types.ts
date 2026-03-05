export type Plan = "free" | "starter" | "pro";
export type GitProvider = "github" | "azure-devops" | "gitlab";
export type AiProvider = "claude" | "openai";
export type ChangelogStatus = "draft" | "published" | "archived";
export type ChangelogItemType =
  | "new"
  | "improved"
  | "fixed"
  | "removed"
  | "security";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          avatar_url: string | null;
          stripe_customer_id: string | null;
          plan: Plan;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          avatar_url?: string | null;
          stripe_customer_id?: string | null;
          plan?: Plan;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string | null;
          avatar_url?: string | null;
          stripe_customer_id?: string | null;
          plan?: Plan;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      projects: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          slug: string;
          git_provider: GitProvider;
          repo_full_name: string;
          git_access_token: string | null;
          webhook_id: string | null;
          ai_provider: AiProvider;
          changelog_tone: string | null;
          is_public: boolean;
          auto_generate: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          slug: string;
          git_provider: GitProvider;
          repo_full_name: string;
          git_access_token?: string | null;
          webhook_id?: string | null;
          ai_provider?: AiProvider;
          changelog_tone?: string | null;
          is_public?: boolean;
          auto_generate?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          slug?: string;
          git_provider?: GitProvider;
          repo_full_name?: string;
          git_access_token?: string | null;
          webhook_id?: string | null;
          ai_provider?: AiProvider;
          changelog_tone?: string | null;
          is_public?: boolean;
          auto_generate?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      changelog_entries: {
        Row: {
          id: string;
          project_id: string;
          title: string;
          summary: string | null;
          version_tag: string | null;
          content_json: unknown;
          status: ChangelogStatus;
          published_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          project_id: string;
          title: string;
          summary?: string | null;
          version_tag?: string | null;
          content_json?: unknown;
          status?: ChangelogStatus;
          published_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          project_id?: string;
          title?: string;
          summary?: string | null;
          version_tag?: string | null;
          content_json?: unknown;
          status?: ChangelogStatus;
          published_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      changelog_items: {
        Row: {
          id: string;
          entry_id: string;
          type: ChangelogItemType;
          title: string;
          description: string | null;
          pr_number: number | null;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          entry_id: string;
          type: ChangelogItemType;
          title: string;
          description?: string | null;
          pr_number?: number | null;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          entry_id?: string;
          type?: ChangelogItemType;
          title?: string;
          description?: string | null;
          pr_number?: number | null;
          sort_order?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      subscribers: {
        Row: {
          id: string;
          project_id: string;
          email: string;
          confirmed: boolean;
          token: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          project_id: string;
          email: string;
          confirmed?: boolean;
          token?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          project_id?: string;
          email?: string;
          confirmed?: boolean;
          token?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      webhook_events: {
        Row: {
          id: string;
          provider: GitProvider;
          external_id: string;
          payload: unknown;
          processed_at: string;
        };
        Insert: {
          id?: string;
          provider: GitProvider;
          external_id: string;
          payload?: unknown;
          processed_at?: string;
        };
        Update: {
          id?: string;
          provider?: GitProvider;
          external_id?: string;
          payload?: unknown;
          processed_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      plan: Plan;
      git_provider: GitProvider;
      ai_provider: AiProvider;
      changelog_status: ChangelogStatus;
      changelog_item_type: ChangelogItemType;
    };
  };
}
