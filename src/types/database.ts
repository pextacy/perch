// Generated from the Postgres schema — do not edit by hand (CLAUDE §6).
// Regenerate with: node scripts/gen-types.mjs  (or `supabase gen types typescript`).
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      companies: {
        Row: {
          id: string;
          owner_user_id: string;
          name: string;
          about: string | null;
          logo_path: string | null;
          verified: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          owner_user_id: string;
          name: string;
          about?: string | null;
          logo_path?: string | null;
          verified?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          owner_user_id?: string;
          name?: string;
          about?: string | null;
          logo_path?: string | null;
          verified?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      jobs: {
        Row: {
          id: string;
          company_id: string;
          title: string;
          description: string;
          skills: string[];
          seniority: Database['public']['Enums']['seniority'];
          work_type: Database['public']['Enums']['work_type'];
          employment_type: Database['public']['Enums']['employment_type'];
          salary_min: number | null;
          salary_max: number | null;
          salary_currency: string;
          location: string | null;
          status: Database['public']['Enums']['job_status'];
          created_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          title: string;
          description: string;
          skills?: string[];
          seniority: Database['public']['Enums']['seniority'];
          work_type: Database['public']['Enums']['work_type'];
          employment_type: Database['public']['Enums']['employment_type'];
          salary_min?: number | null;
          salary_max?: number | null;
          salary_currency?: string;
          location?: string | null;
          status?: Database['public']['Enums']['job_status'];
          created_at?: string;
        };
        Update: {
          id?: string;
          company_id?: string;
          title?: string;
          description?: string;
          skills?: string[];
          seniority?: Database['public']['Enums']['seniority'];
          work_type?: Database['public']['Enums']['work_type'];
          employment_type?: Database['public']['Enums']['employment_type'];
          salary_min?: number | null;
          salary_max?: number | null;
          salary_currency?: string;
          location?: string | null;
          status?: Database['public']['Enums']['job_status'];
          created_at?: string;
        };
        Relationships: [];
      };
      matches: {
        Row: {
          id: string;
          seeker_user_id: string;
          job_id: string;
          status: Database['public']['Enums']['match_status'];
          expires_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          seeker_user_id: string;
          job_id: string;
          status?: Database['public']['Enums']['match_status'];
          expires_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          seeker_user_id?: string;
          job_id?: string;
          status?: Database['public']['Enums']['match_status'];
          expires_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      messages: {
        Row: {
          id: string;
          match_id: string;
          sender_user_id: string;
          body: string;
          created_at: string;
          read_at: string | null;
        };
        Insert: {
          id?: string;
          match_id: string;
          sender_user_id: string;
          body: string;
          created_at?: string;
          read_at?: string | null;
        };
        Update: {
          id?: string;
          match_id?: string;
          sender_user_id?: string;
          body?: string;
          created_at?: string;
          read_at?: string | null;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          role: Database['public']['Enums']['user_role'];
          created_at: string;
        };
        Insert: {
          id: string;
          role: Database['public']['Enums']['user_role'];
          created_at?: string;
        };
        Update: {
          id?: string;
          role?: Database['public']['Enums']['user_role'];
          created_at?: string;
        };
        Relationships: [];
      };
      push_tokens: {
        Row: {
          user_id: string;
          token: string;
          platform: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          token: string;
          platform?: string;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          token?: string;
          platform?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      seeker_profiles: {
        Row: {
          user_id: string;
          headline: string;
          bio: string | null;
          experience_years: number;
          skills: string[];
          seniority: Database['public']['Enums']['seniority'];
          desired_salary_min: number | null;
          desired_salary_max: number | null;
          salary_currency: string;
          salary_visible: boolean;
          work_pref: Database['public']['Enums']['work_type'];
          location: string | null;
          links: Json;
          is_open: boolean;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          headline: string;
          bio?: string | null;
          experience_years?: number;
          skills?: string[];
          seniority: Database['public']['Enums']['seniority'];
          desired_salary_min?: number | null;
          desired_salary_max?: number | null;
          salary_currency?: string;
          salary_visible?: boolean;
          work_pref: Database['public']['Enums']['work_type'];
          location?: string | null;
          links?: Json;
          is_open?: boolean;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          headline?: string;
          bio?: string | null;
          experience_years?: number;
          skills?: string[];
          seniority?: Database['public']['Enums']['seniority'];
          desired_salary_min?: number | null;
          desired_salary_max?: number | null;
          salary_currency?: string;
          salary_visible?: boolean;
          work_pref?: Database['public']['Enums']['work_type'];
          location?: string | null;
          links?: Json;
          is_open?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      swipes: {
        Row: {
          id: string;
          actor_user_id: string;
          target: Database['public']['Enums']['swipe_target'];
          target_id: string;
          direction: Database['public']['Enums']['swipe_dir'];
          created_at: string;
          context_job_id: string | null;
        };
        Insert: {
          id?: string;
          actor_user_id: string;
          target: Database['public']['Enums']['swipe_target'];
          target_id: string;
          direction: Database['public']['Enums']['swipe_dir'];
          created_at?: string;
          context_job_id?: string | null;
        };
        Update: {
          id?: string;
          actor_user_id?: string;
          target?: Database['public']['Enums']['swipe_target'];
          target_id?: string;
          direction?: Database['public']['Enums']['swipe_dir'];
          created_at?: string;
          context_job_id?: string | null;
        };
        Relationships: [];
      };
      undo_events: {
        Row: {
          id: string;
          user_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      chat_overview: {
        Row: {
          match_id: string | null;
          last_body: string | null;
          last_at: string | null;
          last_sender_user_id: string | null;
          unread_count: number | null;
        };
        Relationships: [];
      };
      company_response_stats: {
        Row: {
          company_id: string | null;
          median_minutes: number | null;
          sample_size: number | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      discoverable_jobs_for_seeker: {
        Args: Record<string, never>;
        Returns: Database['public']['Tables']['jobs']['Row'][];
      };
      expire_stale_matches: {
        Args: Record<string, never>;
        Returns: number;
      };
      get_interested_seekers: {
        Args: {
          _seeker_ids: string[];
        };
        Returns: Database['public']['Tables']['seeker_profiles']['Row'][];
      };
      is_company_owner: {
        Args: {
          _company_id: string;
        };
        Returns: boolean;
      };
      is_match_participant: {
        Args: {
          _match_id: string;
        };
        Returns: boolean;
      };
      is_verified_company_owner: {
        Args: {
          _company_id: string;
        };
        Returns: boolean;
      };
      owns_job: {
        Args: {
          _job_id: string;
        };
        Returns: boolean;
      };
      priority_daily_quota: {
        Args: Record<string, never>;
        Returns: number;
      };
      priority_quota_remaining: {
        Args: Record<string, never>;
        Returns: number;
      };
      undo_last_swipe: {
        Args: Record<string, never>;
        Returns: Database['public']['Tables']['swipes']['Row'][];
      };
    };
    Enums: {
      employment_type: 'full_time' | 'part_time' | 'contract' | 'hourly';
      job_status: 'active' | 'paused' | 'closed';
      match_status: 'new' | 'chatting' | 'expired' | 'closed';
      seniority: 'intern' | 'junior' | 'mid' | 'senior' | 'lead';
      swipe_dir: 'left' | 'right' | 'up';
      swipe_target: 'job' | 'seeker';
      user_role: 'seeker' | 'employer';
      work_type: 'remote' | 'hybrid' | 'onsite';
    };
    CompositeTypes: { [_ in never]: never };
  };
};

export type Tables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Row'];
export type TablesInsert<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Insert'];
export type TablesUpdate<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Update'];
export type Enums<T extends keyof Database['public']['Enums']> = Database['public']['Enums'][T];
