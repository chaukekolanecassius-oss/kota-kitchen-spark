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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      app_settings: {
        Row: {
          id: string
          maintenance_message: string | null
          maintenance_mode: boolean
          updated_at: string | null
        }
        Insert: {
          id?: string
          maintenance_message?: string | null
          maintenance_mode?: boolean
          updated_at?: string | null
        }
        Update: {
          id?: string
          maintenance_message?: string | null
          maintenance_mode?: boolean
          updated_at?: string | null
        }
        Relationships: []
      }
      business_applications: {
        Row: {
          address: string | null
          admin_notes: string | null
          business_name: string
          category: string | null
          created_at: string
          delivery_available: boolean | null
          delivery_fee: number | null
          description: string | null
          email: string
          facebook_url: string | null
          id: string
          instagram_url: string | null
          landmark: string | null
          logo_url: string | null
          min_order: number | null
          operating_hours: string | null
          owner_name: string
          phone: string | null
          photo_urls: string[] | null
          province: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          tiktok_url: string | null
          town: string | null
          updated_at: string
          user_id: string | null
          vendor_id: string | null
          whatsapp_number: string | null
        }
        Insert: {
          address?: string | null
          admin_notes?: string | null
          business_name: string
          category?: string | null
          created_at?: string
          delivery_available?: boolean | null
          delivery_fee?: number | null
          description?: string | null
          email: string
          facebook_url?: string | null
          id?: string
          instagram_url?: string | null
          landmark?: string | null
          logo_url?: string | null
          min_order?: number | null
          operating_hours?: string | null
          owner_name: string
          phone?: string | null
          photo_urls?: string[] | null
          province?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          tiktok_url?: string | null
          town?: string | null
          updated_at?: string
          user_id?: string | null
          vendor_id?: string | null
          whatsapp_number?: string | null
        }
        Update: {
          address?: string | null
          admin_notes?: string | null
          business_name?: string
          category?: string | null
          created_at?: string
          delivery_available?: boolean | null
          delivery_fee?: number | null
          description?: string | null
          email?: string
          facebook_url?: string | null
          id?: string
          instagram_url?: string | null
          landmark?: string | null
          logo_url?: string | null
          min_order?: number | null
          operating_hours?: string | null
          owner_name?: string
          phone?: string | null
          photo_urls?: string[] | null
          province?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          tiktok_url?: string | null
          town?: string | null
          updated_at?: string
          user_id?: string | null
          vendor_id?: string | null
          whatsapp_number?: string | null
        }
        Relationships: []
      }
      contact_messages: {
        Row: {
          created_at: string
          customer_email: string
          customer_name: string
          customer_phone: string | null
          id: string
          is_read: boolean | null
          message: string
          replied_at: string | null
          replied_by: string | null
          reply_message: string | null
          vendor_id: string
        }
        Insert: {
          created_at?: string
          customer_email: string
          customer_name: string
          customer_phone?: string | null
          id?: string
          is_read?: boolean | null
          message: string
          replied_at?: string | null
          replied_by?: string | null
          reply_message?: string | null
          vendor_id: string
        }
        Update: {
          created_at?: string
          customer_email?: string
          customer_name?: string
          customer_phone?: string | null
          id?: string
          is_read?: boolean | null
          message?: string
          replied_at?: string | null
          replied_by?: string | null
          reply_message?: string | null
          vendor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contact_messages_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_groups: {
        Row: {
          closed_at: string | null
          countdown_ends_at: string | null
          countdown_started_at: string | null
          created_at: string
          delivery_fee_per_person: number
          id: string
          notes: string | null
          order_count: number
          status: string
        }
        Insert: {
          closed_at?: string | null
          countdown_ends_at?: string | null
          countdown_started_at?: string | null
          created_at?: string
          delivery_fee_per_person?: number
          id?: string
          notes?: string | null
          order_count?: number
          status?: string
        }
        Update: {
          closed_at?: string | null
          countdown_ends_at?: string | null
          countdown_started_at?: string | null
          created_at?: string
          delivery_fee_per_person?: number
          id?: string
          notes?: string | null
          order_count?: number
          status?: string
        }
        Relationships: []
      }
      load_shedding_schedules: {
        Row: {
          created_at: string
          created_by: string | null
          end_datetime: string
          id: string
          is_active: boolean
          notes: string | null
          start_datetime: string
          vendor_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          end_datetime: string
          id?: string
          is_active?: boolean
          notes?: string | null
          start_datetime: string
          vendor_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          end_datetime?: string
          id?: string
          is_active?: boolean
          notes?: string | null
          start_datetime?: string
          vendor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "load_shedding_schedules_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      menu_items: {
        Row: {
          category: string
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          is_available: boolean | null
          name: string
          preparation_time: number | null
          price: number
          rating: number
          rating_count: number
          updated_at: string
          vendor_id: string
        }
        Insert: {
          category: string
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_available?: boolean | null
          name: string
          preparation_time?: number | null
          price: number
          rating?: number
          rating_count?: number
          updated_at?: string
          vendor_id: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_available?: boolean | null
          name?: string
          preparation_time?: number | null
          price?: number
          rating?: number
          rating_count?: number
          updated_at?: string
          vendor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "menu_items_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          child_order_info: Json | null
          created_at: string
          customer_name: string
          customer_phone: string
          delivery_address: string | null
          delivery_fee: number | null
          delivery_group_id: string | null
          delivery_option: string
          id: string
          order_items: Json
          order_number: number | null
          payment_expires_at: string | null
          payment_proof_url: string | null
          payment_status: string
          player_id: string | null
          someone_order_info: Json | null
          special_notes: string | null
          status: string
          total_amount: number
          updated_at: string
          user_id: string | null
          vendor_id: string | null
        }
        Insert: {
          child_order_info?: Json | null
          created_at?: string
          customer_name: string
          customer_phone: string
          delivery_address?: string | null
          delivery_fee?: number | null
          delivery_group_id?: string | null
          delivery_option: string
          id?: string
          order_items?: Json
          order_number?: number | null
          payment_expires_at?: string | null
          payment_proof_url?: string | null
          payment_status?: string
          player_id?: string | null
          someone_order_info?: Json | null
          special_notes?: string | null
          status?: string
          total_amount?: number
          updated_at?: string
          user_id?: string | null
          vendor_id?: string | null
        }
        Update: {
          child_order_info?: Json | null
          created_at?: string
          customer_name?: string
          customer_phone?: string
          delivery_address?: string | null
          delivery_fee?: number | null
          delivery_group_id?: string | null
          delivery_option?: string
          id?: string
          order_items?: Json
          order_number?: number | null
          payment_expires_at?: string | null
          payment_proof_url?: string | null
          payment_status?: string
          player_id?: string | null
          someone_order_info?: Json | null
          special_notes?: string | null
          status?: string
          total_amount?: number
          updated_at?: string
          user_id?: string | null
          vendor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_delivery_group_id_fkey"
            columns: ["delivery_group_id"]
            isOneToOne: false
            referencedRelation: "delivery_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      pending_payments: {
        Row: {
          amount: number
          created_at: string
          id: string
          order_data: Json
          order_id: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          id?: string
          order_data: Json
          order_id?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          order_data?: Json
          order_id?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pending_payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          full_name: string | null
          id: string
          is_top_customer: boolean | null
          nearest_shop: string | null
          onesignal_player_id: string | null
          top_customer_since: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          email: string
          full_name?: string | null
          id?: string
          is_top_customer?: boolean | null
          nearest_shop?: string | null
          onesignal_player_id?: string | null
          top_customer_since?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
          is_top_customer?: boolean | null
          nearest_shop?: string | null
          onesignal_player_id?: string | null
          top_customer_since?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          user_id: string | null
        }
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          user_id?: string | null
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          user_id?: string | null
        }
        Relationships: []
      }
      reward_code_attempts: {
        Row: {
          attempted_at: string
          id: string
          user_id: string
          vendor_id: string
          was_successful: boolean
        }
        Insert: {
          attempted_at?: string
          id?: string
          user_id: string
          vendor_id: string
          was_successful?: boolean
        }
        Update: {
          attempted_at?: string
          id?: string
          user_id?: string
          vendor_id?: string
          was_successful?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "reward_code_attempts_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      reward_codes: {
        Row: {
          code_hash: string
          code_prefix: string
          created_at: string
          expired_at: string | null
          id: string
          reward_id: string
          status: Database["public"]["Enums"]["reward_status"]
          used_at: string | null
        }
        Insert: {
          code_hash: string
          code_prefix: string
          created_at?: string
          expired_at?: string | null
          id?: string
          reward_id: string
          status?: Database["public"]["Enums"]["reward_status"]
          used_at?: string | null
        }
        Update: {
          code_hash?: string
          code_prefix?: string
          created_at?: string
          expired_at?: string | null
          id?: string
          reward_id?: string
          status?: Database["public"]["Enums"]["reward_status"]
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reward_codes_reward_id_fkey"
            columns: ["reward_id"]
            isOneToOne: false
            referencedRelation: "rewards"
            referencedColumns: ["id"]
          },
        ]
      }
      reward_redemptions: {
        Row: {
          device_fingerprint: string | null
          id: string
          ip_address: string | null
          redeemed_at: string
          redeemed_by: string
          reward_code_id: string
          vendor_id: string
        }
        Insert: {
          device_fingerprint?: string | null
          id?: string
          ip_address?: string | null
          redeemed_at?: string
          redeemed_by: string
          reward_code_id: string
          vendor_id: string
        }
        Update: {
          device_fingerprint?: string | null
          id?: string
          ip_address?: string | null
          redeemed_at?: string
          redeemed_by?: string
          reward_code_id?: string
          vendor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reward_redemptions_reward_code_id_fkey"
            columns: ["reward_code_id"]
            isOneToOne: false
            referencedRelation: "reward_codes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reward_redemptions_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      rewards: {
        Row: {
          created_at: string
          created_by: string
          customer_email: string
          description: string
          expires_at: string
          id: string
          reward_type: Database["public"]["Enums"]["reward_type"]
          reward_value: string
          vendor_id: string
        }
        Insert: {
          created_at?: string
          created_by: string
          customer_email: string
          description: string
          expires_at: string
          id?: string
          reward_type: Database["public"]["Enums"]["reward_type"]
          reward_value: string
          vendor_id: string
        }
        Update: {
          created_at?: string
          created_by?: string
          customer_email?: string
          description?: string
          expires_at?: string
          id?: string
          reward_type?: Database["public"]["Enums"]["reward_type"]
          reward_value?: string
          vendor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rewards_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      user_account_status: {
        Row: {
          action_by: string | null
          created_at: string
          id: string
          reason: string | null
          status: Database["public"]["Enums"]["account_status"]
          suspended_until: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          action_by?: string | null
          created_at?: string
          id?: string
          reason?: string | null
          status?: Database["public"]["Enums"]["account_status"]
          suspended_until?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          action_by?: string | null
          created_at?: string
          id?: string
          reason?: string | null
          status?: Database["public"]["Enums"]["account_status"]
          suspended_until?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vendor_roles: {
        Row: {
          created_at: string
          id: string
          role: string
          user_id: string
          vendor_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: string
          user_id: string
          vendor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: string
          user_id?: string
          vendor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vendor_roles_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      vendor_settings: {
        Row: {
          accepts_card_payment: boolean | null
          accepts_delivery: boolean | null
          accepts_pickup: boolean | null
          auto_accept_orders: boolean | null
          created_at: string
          delivery_radius_km: number | null
          id: string
          minimum_order_amount: number | null
          updated_at: string
          vendor_id: string
        }
        Insert: {
          accepts_card_payment?: boolean | null
          accepts_delivery?: boolean | null
          accepts_pickup?: boolean | null
          auto_accept_orders?: boolean | null
          created_at?: string
          delivery_radius_km?: number | null
          id?: string
          minimum_order_amount?: number | null
          updated_at?: string
          vendor_id: string
        }
        Update: {
          accepts_card_payment?: boolean | null
          accepts_delivery?: boolean | null
          accepts_pickup?: boolean | null
          auto_accept_orders?: boolean | null
          created_at?: string
          delivery_radius_km?: number | null
          id?: string
          minimum_order_amount?: number | null
          updated_at?: string
          vendor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vendor_settings_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: true
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      vendors: {
        Row: {
          address: string | null
          admin_notes: string | null
          banner_url: string | null
          business_credentials_claimed: boolean
          business_name: string
          category: string | null
          commission_rate: number | null
          created_at: string
          delivery_available: boolean | null
          delivery_fee: number | null
          description: string | null
          eft_account_name: string | null
          eft_account_number: string | null
          eft_bank_name: string | null
          eft_branch_code: string | null
          email: string | null
          facebook_url: string | null
          hero_url: string | null
          id: string
          inactivity_warning_sent_at: string | null
          instagram_url: string | null
          is_load_shedding: boolean | null
          landmark: string | null
          last_activity_at: string
          latitude: number | null
          location: string | null
          logo_url: string | null
          longitude: number | null
          min_order: number | null
          opening_hours_text: string | null
          operating_hours: Json | null
          owner_id: string | null
          owner_name: string | null
          phone: string | null
          photo_urls: string[] | null
          place: string | null
          province: string | null
          rating: number
          rating_count: number
          slug: string
          status: string
          tiktok_url: string | null
          town: string | null
          updated_at: string
          whatsapp_number: string | null
        }
        Insert: {
          address?: string | null
          admin_notes?: string | null
          banner_url?: string | null
          business_credentials_claimed?: boolean
          business_name: string
          category?: string | null
          commission_rate?: number | null
          created_at?: string
          delivery_available?: boolean | null
          delivery_fee?: number | null
          description?: string | null
          eft_account_name?: string | null
          eft_account_number?: string | null
          eft_bank_name?: string | null
          eft_branch_code?: string | null
          email?: string | null
          facebook_url?: string | null
          hero_url?: string | null
          id?: string
          inactivity_warning_sent_at?: string | null
          instagram_url?: string | null
          is_load_shedding?: boolean | null
          landmark?: string | null
          last_activity_at?: string
          latitude?: number | null
          location?: string | null
          logo_url?: string | null
          longitude?: number | null
          min_order?: number | null
          opening_hours_text?: string | null
          operating_hours?: Json | null
          owner_id?: string | null
          owner_name?: string | null
          phone?: string | null
          photo_urls?: string[] | null
          place?: string | null
          province?: string | null
          rating?: number
          rating_count?: number
          slug: string
          status?: string
          tiktok_url?: string | null
          town?: string | null
          updated_at?: string
          whatsapp_number?: string | null
        }
        Update: {
          address?: string | null
          admin_notes?: string | null
          banner_url?: string | null
          business_credentials_claimed?: boolean
          business_name?: string
          category?: string | null
          commission_rate?: number | null
          created_at?: string
          delivery_available?: boolean | null
          delivery_fee?: number | null
          description?: string | null
          eft_account_name?: string | null
          eft_account_number?: string | null
          eft_bank_name?: string | null
          eft_branch_code?: string | null
          email?: string | null
          facebook_url?: string | null
          hero_url?: string | null
          id?: string
          inactivity_warning_sent_at?: string | null
          instagram_url?: string | null
          is_load_shedding?: boolean | null
          landmark?: string | null
          last_activity_at?: string
          latitude?: number | null
          location?: string | null
          logo_url?: string | null
          longitude?: number | null
          min_order?: number | null
          opening_hours_text?: string | null
          operating_hours?: Json | null
          owner_id?: string | null
          owner_name?: string | null
          phone?: string | null
          photo_urls?: string[] | null
          place?: string | null
          province?: string | null
          rating?: number
          rating_count?: number
          slug?: string
          status?: string
          tiktok_url?: string | null
          town?: string | null
          updated_at?: string
          whatsapp_number?: string | null
        }
        Relationships: []
      }
      verification_codes: {
        Row: {
          code: string
          created_at: string
          email: string
          expires_at: string
          full_name: string | null
          id: string
          password_hash: string
          selected_store: string | null
        }
        Insert: {
          code: string
          created_at?: string
          email: string
          expires_at: string
          full_name?: string | null
          id?: string
          password_hash: string
          selected_store?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          email?: string
          expires_at?: string
          full_name?: string | null
          id?: string
          password_hash?: string
          selected_store?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_manage_vendor_image_path: {
        Args: { _name: string }
        Returns: boolean
      }
      check_reward_rate_limit: {
        Args: { _user_id: string; _vendor_id: string }
        Returns: boolean
      }
      cleanup_expired_verification_codes: { Args: never; Returns: undefined }
      close_expired_delivery_groups: { Args: never; Returns: undefined }
      expire_pending_payments: { Args: never; Returns: undefined }
      get_my_vendors: {
        Args: never
        Returns: {
          address: string
          admin_notes: string
          business_name: string
          category: string
          created_at: string
          description: string
          email: string
          id: string
          logo_url: string
          phone: string
          photo_urls: string[]
          province: string
          status: string
          town: string
        }[]
      }
      get_next_order_number: { Args: never; Returns: number }
      get_or_create_delivery_group: { Args: never; Returns: string }
      get_user_vendor_ids: { Args: { _user_id: string }; Returns: string[] }
      get_vendor_eft_details: {
        Args: { _vendor_id: string }
        Returns: {
          eft_account_name: string
          eft_account_number: string
          eft_bank_name: string
          eft_branch_code: string
        }[]
      }
      get_vendor_private_details: {
        Args: { _vendor_id: string }
        Returns: {
          admin_notes: string
          eft_account_name: string
          eft_account_number: string
          eft_bank_name: string
          eft_branch_code: string
          email: string
          id: string
          owner_name: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      has_vendor_role: {
        Args: { _role: string; _user_id: string; _vendor_id: string }
        Returns: boolean
      }
      is_vendor_staff: {
        Args: { _user_id: string; _vendor_id: string }
        Returns: boolean
      }
      reset_delivery_groups: { Args: never; Returns: undefined }
      update_expired_reward_codes: { Args: never; Returns: undefined }
    }
    Enums: {
      account_status: "active" | "suspended" | "banned" | "blocked"
      app_role:
        | "admin"
        | "moderator"
        | "user"
        | "vendor_owner"
        | "vendor_manager"
        | "vendor_staff"
        | "owner"
      reward_status: "active" | "used" | "expired"
      reward_type: "percentage_discount" | "fixed_discount" | "free_item"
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
      account_status: ["active", "suspended", "banned", "blocked"],
      app_role: [
        "admin",
        "moderator",
        "user",
        "vendor_owner",
        "vendor_manager",
        "vendor_staff",
        "owner",
      ],
      reward_status: ["active", "used", "expired"],
      reward_type: ["percentage_discount", "fixed_discount", "free_item"],
    },
  },
} as const
