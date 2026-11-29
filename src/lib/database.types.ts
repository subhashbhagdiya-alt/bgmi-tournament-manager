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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      app_admins: {
        Row: {
          added_by: string | null
          created_at: string
          user_id: string
        }
        Insert: {
          added_by?: string | null
          created_at?: string
          user_id: string
        }
        Update: {
          added_by?: string | null
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string
          actor_user_id: string | null
          created_at: string
          details: Json
          entity_id: string | null
          entity_type: string
          id: number
          request_id: string | null
        }
        Insert: {
          action: string
          actor_user_id?: string | null
          created_at?: string
          details?: Json
          entity_id?: string | null
          entity_type: string
          id?: never
          request_id?: string | null
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          created_at?: string
          details?: Json
          entity_id?: string | null
          entity_type?: string
          id?: never
          request_id?: string | null
        }
        Relationships: []
      }
      free_entry_coupons: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          mode: Database["public"]["Enums"]["tournament_mode"]
          points_cost: number
          registration_id: string | null
          status: string
          user_id: string
        }
        Insert: {
          created_at?: string
          expires_at?: string
          id?: string
          mode: Database["public"]["Enums"]["tournament_mode"]
          points_cost: number
          registration_id?: string | null
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          mode?: Database["public"]["Enums"]["tournament_mode"]
          points_cost?: number
          registration_id?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "free_entry_coupons_registration_id_fkey"
            columns: ["registration_id"]
            isOneToOne: false
            referencedRelation: "registrations"
            referencedColumns: ["id"]
          },
        ]
      }
      match_results: {
        Row: {
          created_at: string
          id: string
          kills: number
          placement: number | null
          points: number
          prize_paise: number
          registration_id: string
          tournament_id: string
          verified_at: string | null
          verified_by: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          kills?: number
          placement?: number | null
          points?: number
          prize_paise?: number
          registration_id: string
          tournament_id: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          kills?: number
          placement?: number | null
          points?: number
          prize_paise?: number
          registration_id?: string
          tournament_id?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "match_results_registration_id_fkey"
            columns: ["registration_id"]
            isOneToOne: false
            referencedRelation: "registrations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_results_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          category: string
          created_at: string
          id: string
          read_at: string | null
          title: string
          user_id: string
        }
        Insert: {
          body: string
          category: string
          created_at?: string
          id?: string
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string
          category?: string
          created_at?: string
          id?: string
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      payment_transactions: {
        Row: {
          amount_paise: number
          created_at: string
          id: string
          idempotency_key: string
          provider: string
          provider_order_id: string | null
          provider_payment_id: string | null
          registration_id: string | null
          status: Database["public"]["Enums"]["payment_status"]
          user_id: string
          verified_at: string | null
        }
        Insert: {
          amount_paise: number
          created_at?: string
          id?: string
          idempotency_key: string
          provider: string
          provider_order_id?: string | null
          provider_payment_id?: string | null
          registration_id?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          user_id: string
          verified_at?: string | null
        }
        Update: {
          amount_paise?: number
          created_at?: string
          id?: string
          idempotency_key?: string
          provider?: string
          provider_order_id?: string | null
          provider_payment_id?: string | null
          registration_id?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          user_id?: string
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_transactions_registration_id_fkey"
            columns: ["registration_id"]
            isOneToOne: false
            referencedRelation: "registrations"
            referencedColumns: ["id"]
          },
        ]
      }
      player_game_profiles: {
        Row: {
          game: string
          gaming_name: string
          gaming_uid: string
          updated_at: string
          user_id: string
        }
        Insert: {
          game?: string
          gaming_name: string
          gaming_uid: string
          updated_at?: string
          user_id: string
        }
        Update: {
          game?: string
          gaming_name?: string
          gaming_uid?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      points_ledger: {
        Row: {
          created_at: string
          id: string
          points: number
          reason: string
          reference: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          points: number
          reason: string
          reference: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          points?: number
          reason?: string
          reference?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bgmi_id: string | null
          created_at: string
          display_name: string
          role: string
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          bgmi_id?: string | null
          created_at?: string
          display_name?: string
          role?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          bgmi_id?: string | null
          created_at?: string
          display_name?: string
          role?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      registrations: {
        Row: {
          captain_user_id: string
          created_at: string
          entry_fee_paise: number
          id: string
          status: Database["public"]["Enums"]["registration_status"]
          team_id: string | null
          tournament_id: string
        }
        Insert: {
          captain_user_id: string
          created_at?: string
          entry_fee_paise: number
          id?: string
          status?: Database["public"]["Enums"]["registration_status"]
          team_id?: string | null
          tournament_id: string
        }
        Update: {
          captain_user_id?: string
          created_at?: string
          entry_fee_paise?: number
          id?: string
          status?: Database["public"]["Enums"]["registration_status"]
          team_id?: string | null
          tournament_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "registrations_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "registrations_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      support_tickets: {
        Row: {
          admin_response: string | null
          category: string
          created_at: string
          id: string
          message: string
          registration_id: string | null
          responded_at: string | null
          responded_by: string | null
          status: string
          subject: string
          updated_at: string
          user_id: string
        }
        Insert: {
          admin_response?: string | null
          category: string
          created_at?: string
          id?: string
          message: string
          registration_id?: string | null
          responded_at?: string | null
          responded_by?: string | null
          status?: string
          subject: string
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_response?: string | null
          category?: string
          created_at?: string
          id?: string
          message?: string
          registration_id?: string | null
          responded_at?: string | null
          responded_by?: string | null
          status?: string
          subject?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_tickets_registration_id_fkey"
            columns: ["registration_id"]
            isOneToOne: false
            referencedRelation: "registrations"
            referencedColumns: ["id"]
          },
        ]
      }
      team_members: {
        Row: {
          created_at: string
          joined_at: string | null
          status: Database["public"]["Enums"]["team_member_status"]
          team_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          joined_at?: string | null
          status?: Database["public"]["Enums"]["team_member_status"]
          team_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          joined_at?: string | null
          status?: Database["public"]["Enums"]["team_member_status"]
          team_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_members_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      teams: {
        Row: {
          created_at: string
          id: string
          invite_code_hash: string | null
          mode: Database["public"]["Enums"]["tournament_mode"]
          name: string
          owner_user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          invite_code_hash?: string | null
          mode: Database["public"]["Enums"]["tournament_mode"]
          name: string
          owner_user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          invite_code_hash?: string | null
          mode?: Database["public"]["Enums"]["tournament_mode"]
          name?: string
          owner_user_id?: string
        }
        Relationships: []
      }
      tournament_room_credentials: {
        Row: {
          reveal_at: string
          room_id: string
          room_password: string
          tournament_id: string
          updated_at: string
        }
        Insert: {
          reveal_at: string
          room_id: string
          room_password: string
          tournament_id: string
          updated_at?: string
        }
        Update: {
          reveal_at?: string
          room_id?: string
          room_password?: string
          tournament_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tournament_room_credentials_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: true
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      tournaments: {
        Row: {
          created_at: string
          entry_fee_paise: number
          id: string
          map: Database["public"]["Enums"]["tournament_map"]
          max_teams: number
          min_teams: number
          mode: Database["public"]["Enums"]["tournament_mode"]
          prize_structure: Json
          registration_closes_at: string | null
          rules: Json
          starts_at: string | null
          status: Database["public"]["Enums"]["tournament_status"]
          team_size: number
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          entry_fee_paise: number
          id?: string
          map: Database["public"]["Enums"]["tournament_map"]
          max_teams: number
          min_teams: number
          mode: Database["public"]["Enums"]["tournament_mode"]
          prize_structure?: Json
          registration_closes_at?: string | null
          rules?: Json
          starts_at?: string | null
          status?: Database["public"]["Enums"]["tournament_status"]
          team_size: number
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          entry_fee_paise?: number
          id?: string
          map?: Database["public"]["Enums"]["tournament_map"]
          max_teams?: number
          min_teams?: number
          mode?: Database["public"]["Enums"]["tournament_mode"]
          prize_structure?: Json
          registration_closes_at?: string | null
          rules?: Json
          starts_at?: string | null
          status?: Database["public"]["Enums"]["tournament_status"]
          team_size?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      wallet_ledger: {
        Row: {
          amount_paise: number
          created_at: string
          entry_type: string
          id: string
          metadata: Json
          reference: string
          transaction_id: string | null
          user_id: string
        }
        Insert: {
          amount_paise: number
          created_at?: string
          entry_type: string
          id?: string
          metadata?: Json
          reference: string
          transaction_id?: string | null
          user_id: string
        }
        Update: {
          amount_paise?: number
          created_at?: string
          entry_type?: string
          id?: string
          metadata?: Json
          reference?: string
          transaction_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wallet_ledger_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "payment_transactions"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_correct_match_result: {
        Args: {
          p_kills: number
          p_placement: number
          p_points: number
          p_prize_paise: number
          p_result_id: string
        }
        Returns: undefined
      }
      admin_create_tournament: {
        Args: {
          p_entry_fee_paise: number
          p_map: Database["public"]["Enums"]["tournament_map"]
          p_max_teams: number
          p_min_teams: number
          p_mode: Database["public"]["Enums"]["tournament_mode"]
          p_prize_structure: Json
          p_registration_closes_at: string
          p_rules?: Json
          p_starts_at: string
          p_team_size: number
          p_title: string
        }
        Returns: string
      }
      admin_get_registrations: {
        Args: { p_tournament_id: string }
        Returns: {
          captain_user_id: string
          entry_fee_paise: number
          gaming_name: string
          registration_id: string
          roster: Json
          status: Database["public"]["Enums"]["registration_status"]
          team_id: string
          team_name: string
        }[]
      }
      admin_list_audit_logs: {
        Args: never
        Returns: {
          action: string
          actor_user_id: string
          created_at: string
          details: Json
          entity_id: string
          entity_type: string
          log_id: number
          request_id: string
        }[]
      }
      admin_list_match_results: {
        Args: never
        Returns: {
          kills: number
          participant: string
          placement: number
          points: number
          prize_paise: number
          registration_id: string
          result_id: string
          tournament_title: string
          verified_at: string
        }[]
      }
      admin_list_support_tickets: {
        Args: never
        Returns: {
          admin_response: string | null
          category: string
          created_at: string
          id: string
          message: string
          registration_id: string | null
          responded_at: string | null
          responded_by: string | null
          status: string
          subject: string
          updated_at: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "support_tickets"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      admin_list_tournaments: {
        Args: never
        Returns: {
          created_at: string
          entry_fee_paise: number
          id: string
          map: Database["public"]["Enums"]["tournament_map"]
          max_teams: number
          min_teams: number
          mode: Database["public"]["Enums"]["tournament_mode"]
          prize_structure: Json
          registration_closes_at: string | null
          rules: Json
          starts_at: string | null
          status: Database["public"]["Enums"]["tournament_status"]
          team_size: number
          title: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "tournaments"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      admin_record_match_result: {
        Args: {
          p_kills: number
          p_placement: number
          p_points: number
          p_prize_paise: number
          p_registration_id: string
        }
        Returns: string
      }
      admin_reply_support_ticket: {
        Args: { p_response: string; p_status: string; p_ticket_id: string }
        Returns: undefined
      }
      admin_set_room_credentials: {
        Args: { p_password: string; p_room_id: string; p_tournament_id: string }
        Returns: undefined
      }
      admin_set_tournament_status: {
        Args: {
          p_status: Database["public"]["Enums"]["tournament_status"]
          p_tournament_id: string
        }
        Returns: undefined
      }
      admin_update_tournament: {
        Args: {
          p_entry_fee_paise: number
          p_map: Database["public"]["Enums"]["tournament_map"]
          p_max_teams: number
          p_min_teams: number
          p_mode: Database["public"]["Enums"]["tournament_mode"]
          p_prize_structure: Json
          p_registration_closes_at: string
          p_rules?: Json
          p_starts_at: string
          p_team_size: number
          p_title: string
          p_tournament_id: string
        }
        Returns: undefined
      }
      cancel_my_registration: {
        Args: { p_registration_id: string }
        Returns: undefined
      }
      captain_remove_team_member: {
        Args: { p_team_id: string; p_user_id: string }
        Returns: undefined
      }
      create_support_ticket: {
        Args: {
          p_category: string
          p_message: string
          p_registration_id: string
          p_subject: string
        }
        Returns: string
      }
      create_team: {
        Args: {
          p_mode: Database["public"]["Enums"]["tournament_mode"]
          p_name: string
        }
        Returns: Json
      }
      get_my_match_results: {
        Args: never
        Returns: {
          kills: number
          placement: number
          points: number
          prize_paise: number
          tournament_title: string
          verified_at: string
        }[]
      }
      get_my_notifications: {
        Args: never
        Returns: {
          body: string
          category: string
          created_at: string
          id: string
          read_at: string
          title: string
        }[]
      }
      get_my_points: { Args: never; Returns: number }
      get_my_points_history: {
        Args: never
        Returns: {
          created_at: string
          ledger_id: string
          points: number
          reason: string
          reference: string
        }[]
      }
      get_my_registrations: {
        Args: never
        Returns: {
          entry_fee_paise: number
          is_captain: boolean
          map: Database["public"]["Enums"]["tournament_map"]
          mode: Database["public"]["Enums"]["tournament_mode"]
          registration_id: string
          starts_at: string
          status: Database["public"]["Enums"]["registration_status"]
          team_id: string
          tournament_id: string
          tournament_title: string
        }[]
      }
      get_my_support_tickets: {
        Args: never
        Returns: {
          admin_response: string
          category: string
          created_at: string
          id: string
          message: string
          registration_id: string
          status: string
          subject: string
          updated_at: string
        }[]
      }
      get_my_teams: { Args: never; Returns: Json }
      get_my_tournament_room: {
        Args: { p_tournament_id: string }
        Returns: {
          reveal_at: string
          room_id: string
          room_password: string
        }[]
      }
      get_public_leaderboard: {
        Args: never
        Returns: {
          player_name: string
          points: number
        }[]
      }
      get_tournament_capacity: {
        Args: never
        Returns: {
          active_count: number
          confirmed_count: number
          tournament_id: string
        }[]
      }
      is_app_admin: { Args: never; Returns: boolean }
      join_team_by_code: { Args: { p_invite_code: string }; Returns: Json }
      leave_team: { Args: { p_team_id: string }; Returns: undefined }
      mark_notification_read: {
        Args: { p_notification_id: string }
        Returns: undefined
      }
      redeem_points_for_free_entry: {
        Args: { p_mode: Database["public"]["Enums"]["tournament_mode"] }
        Returns: string
      }
      register_for_tournament: {
        Args: {
          p_free_entry_coupon_id?: string
          p_team_id: string
          p_tournament_id: string
        }
        Returns: string
      }
      rotate_team_invite: { Args: { p_team_id: string }; Returns: Json }
      transfer_team_captain: {
        Args: { p_new_captain_user_id: string; p_team_id: string }
        Returns: undefined
      }
    }
    Enums: {
      payment_status:
        | "created"
        | "pending"
        | "verified"
        | "failed"
        | "refunded"
        | "partially_refunded"
      registration_status:
        | "pending"
        | "confirmed"
        | "waitlisted"
        | "cancelled"
        | "refunded"
      team_member_status: "invited" | "accepted" | "declined" | "removed"
      tournament_map: "livik" | "erangel" | "miramar" | "tdm"
      tournament_mode: "solo" | "duo" | "squad" | "tdm"
      tournament_status:
        | "draft"
        | "open"
        | "full"
        | "locked"
        | "live"
        | "completed"
        | "cancelled"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
      payment_status: [
        "created",
        "pending",
        "verified",
        "failed",
        "refunded",
        "partially_refunded",
      ],
      registration_status: [
        "pending",
        "confirmed",
        "waitlisted",
        "cancelled",
        "refunded",
      ],
      team_member_status: ["invited", "accepted", "declined", "removed"],
      tournament_map: ["livik", "erangel", "miramar", "tdm"],
      tournament_mode: ["solo", "duo", "squad", "tdm"],
      tournament_status: [
        "draft",
        "open",
        "full",
        "locked",
        "live",
        "completed",
        "cancelled",
      ],
    },
  },
} as const
