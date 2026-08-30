// Generated from the live Supabase project (sadymvypseezbgfnekfj) via the
// management API — do not edit by hand. Regenerate after every migration.
// (`reports` is a legacy pre-Mohalla table kept in the project; unused here.)

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      case_events: {
        Row: {
          actor_id: string | null
          case_id: string
          created_at: string
          id: number
          note: string | null
          status: Database["public"]["Enums"]["case_status"]
        }
        Insert: {
          actor_id?: string | null
          case_id: string
          created_at?: string
          id?: never
          note?: string | null
          status: Database["public"]["Enums"]["case_status"]
        }
        Update: {
          actor_id?: string | null
          case_id?: string
          created_at?: string
          id?: never
          note?: string | null
          status?: Database["public"]["Enums"]["case_status"]
        }
        Relationships: [
          {
            foreignKeyName: "case_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "case_events_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
        ]
      }
      case_media: {
        Row: {
          case_id: string
          id: number
          kind: Database["public"]["Enums"]["media_kind"]
          position: number
          uri: string
        }
        Insert: {
          case_id: string
          id?: never
          kind: Database["public"]["Enums"]["media_kind"]
          position?: number
          uri: string
        }
        Update: {
          case_id?: string
          id?: never
          kind?: Database["public"]["Enums"]["media_kind"]
          position?: number
          uri?: string
        }
        Relationships: [
          {
            foreignKeyName: "case_media_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
        ]
      }
      cases: {
        Row: {
          address: string | null
          anonymous: boolean
          category: Database["public"]["Enums"]["case_category"]
          claimed_by: string | null
          created_at: string
          description: string
          id: string
          lat: number
          lng: number
          reporter_id: string | null
          resolution_proof_uri: string | null
          sos: boolean
          status: Database["public"]["Enums"]["case_status"]
          thanked: boolean
        }
        Insert: {
          address?: string | null
          anonymous?: boolean
          category: Database["public"]["Enums"]["case_category"]
          claimed_by?: string | null
          created_at?: string
          description?: string
          id?: string
          lat: number
          lng: number
          reporter_id?: string | null
          resolution_proof_uri?: string | null
          sos?: boolean
          status?: Database["public"]["Enums"]["case_status"]
          thanked?: boolean
        }
        Update: {
          address?: string | null
          anonymous?: boolean
          category?: Database["public"]["Enums"]["case_category"]
          claimed_by?: string | null
          created_at?: string
          description?: string
          id?: string
          lat?: number
          lng?: number
          reporter_id?: string | null
          resolution_proof_uri?: string | null
          sos?: boolean
          status?: Database["public"]["Enums"]["case_status"]
          thanked?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "cases_claimed_by_fkey"
            columns: ["claimed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cases_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      post_comments: {
        Row: {
          author_id: string
          created_at: string
          id: string
          post_id: string
          text: string
        }
        Insert: {
          author_id: string
          created_at?: string
          id?: string
          post_id: string
          text: string
        }
        Update: {
          author_id?: string
          created_at?: string
          id?: string
          post_id?: string
          text?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_comments_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      post_likes: {
        Row: {
          created_at: string | null
          post_id: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          author_id: string
          created_at: string
          id: string
          media_kind: Database["public"]["Enums"]["media_kind"] | null
          media_uri: string | null
          text: string
        }
        Insert: {
          author_id: string
          created_at?: string
          id?: string
          media_kind?: Database["public"]["Enums"]["media_kind"] | null
          media_uri?: string | null
          text: string
        }
        Update: {
          author_id?: string
          created_at?: string
          id?: string
          media_kind?: Database["public"]["Enums"]["media_kind"] | null
          media_uri?: string | null
          text?: string
        }
        Relationships: [
          {
            foreignKeyName: "posts_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          animals_helped: number
          cases_resolved: number
          created_at: string
          id: string
          is_volunteer: boolean
          name: string
          phone: string
          reports_made: number
          volunteer_verified: boolean
        }
        Insert: {
          animals_helped?: number
          cases_resolved?: number
          created_at?: string
          id: string
          is_volunteer?: boolean
          name?: string
          phone?: string
          reports_made?: number
          volunteer_verified?: boolean
        }
        Update: {
          animals_helped?: number
          cases_resolved?: number
          created_at?: string
          id?: string
          is_volunteer?: boolean
          name?: string
          phone?: string
          reports_made?: number
          volunteer_verified?: boolean
        }
        Relationships: []
      }
      reports: {
        Row: {
          created_at: string
          description: string | null
          id: number
          image_url: string | null
          location: unknown
          reporter_id: string | null
          status: string | null
          title: string | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: number
          image_url?: string | null
          location?: unknown
          reporter_id?: string | null
          status?: string | null
          title?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: number
          image_url?: string | null
          location?: unknown
          reporter_id?: string | null
          status?: string | null
          title?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_case: {
        Args: { p_case_id: string }
        Returns: {
          address: string | null
          anonymous: boolean
          category: Database["public"]["Enums"]["case_category"]
          claimed_by: string | null
          created_at: string
          description: string
          id: string
          lat: number
          lng: number
          reporter_id: string | null
          resolution_proof_uri: string | null
          sos: boolean
          status: Database["public"]["Enums"]["case_status"]
          thanked: boolean
        }
        SetofOptions: {
          from: "*"
          to: "cases"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_case: {
        Args: {
          p_address: string
          p_anonymous: boolean
          p_category: Database["public"]["Enums"]["case_category"]
          p_description: string
          p_lat: number
          p_lng: number
          p_media?: Json
          p_sos: boolean
        }
        Returns: {
          address: string | null
          anonymous: boolean
          category: Database["public"]["Enums"]["case_category"]
          claimed_by: string | null
          created_at: string
          description: string
          id: string
          lat: number
          lng: number
          reporter_id: string | null
          resolution_proof_uri: string | null
          sos: boolean
          status: Database["public"]["Enums"]["case_status"]
          thanked: boolean
        }
        SetofOptions: {
          from: "*"
          to: "cases"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      mint_case_id: { Args: never; Returns: string }
      resolve_case: {
        Args: { p_case_id: string; p_note?: string; p_proof_uri?: string }
        Returns: {
          address: string | null
          anonymous: boolean
          category: Database["public"]["Enums"]["case_category"]
          claimed_by: string | null
          created_at: string
          description: string
          id: string
          lat: number
          lng: number
          reporter_id: string | null
          resolution_proof_uri: string | null
          sos: boolean
          status: Database["public"]["Enums"]["case_status"]
          thanked: boolean
        }
        SetofOptions: {
          from: "*"
          to: "cases"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      thank_volunteer: {
        Args: { p_case_id: string }
        Returns: {
          address: string | null
          anonymous: boolean
          category: Database["public"]["Enums"]["case_category"]
          claimed_by: string | null
          created_at: string
          description: string
          id: string
          lat: number
          lng: number
          reporter_id: string | null
          resolution_proof_uri: string | null
          sos: boolean
          status: Database["public"]["Enums"]["case_status"]
          thanked: boolean
        }
        SetofOptions: {
          from: "*"
          to: "cases"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      update_case_status: {
        Args: {
          p_case_id: string
          p_note?: string
          p_status: Database["public"]["Enums"]["case_status"]
        }
        Returns: {
          address: string | null
          anonymous: boolean
          category: Database["public"]["Enums"]["case_category"]
          claimed_by: string | null
          created_at: string
          description: string
          id: string
          lat: number
          lng: number
          reporter_id: string | null
          resolution_proof_uri: string | null
          sos: boolean
          status: Database["public"]["Enums"]["case_status"]
          thanked: boolean
        }
        SetofOptions: {
          from: "*"
          to: "cases"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      case_category: "injured" | "abuse" | "stray_hazard" | "dead"
      case_status: "reported" | "acknowledged" | "resolved"
      media_kind: "photo" | "video"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      case_category: ["injured", "abuse", "stray_hazard", "dead"],
      case_status: ["reported", "acknowledged", "resolved"],
      media_kind: ["photo", "video"],
    },
  },
} as const
