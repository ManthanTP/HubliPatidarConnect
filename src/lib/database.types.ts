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
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      app_settings: {
        Row: {
          is_public: boolean
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          is_public?: boolean
          key: string
          updated_at?: string
          value: NonNullable<Json>
        }
        Update: {
          is_public?: boolean
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          after: Json | null
          before: Json | null
          created_at: string
          entity: string
          entity_id: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          after?: Json | null
          before?: Json | null
          created_at?: string
          entity: string
          entity_id?: string | null
          id?: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          after?: Json | null
          before?: Json | null
          created_at?: string
          entity?: string
          entity_id?: string | null
          id?: string
        }
        Relationships: []
      }
      banners: {
        Row: {
          created_at: string
          created_by: string | null
          ends_at: string
          id: string
          image_url: string | null
          is_active: boolean
          starts_at: string
          text_en: string
          text_gu: string
          text_hi: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          ends_at: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          starts_at: string
          text_en: string
          text_gu: string
          text_hi: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          ends_at?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          starts_at?: string
          text_en?: string
          text_gu?: string
          text_hi?: string
        }
        Relationships: []
      }
      board_posts: {
        Row: {
          author_id: string
          contact_note: string | null
          created_at: string
          description: string
          expires_at: string
          id: string
          is_resolved: boolean
          reviewed_by: string | null
          status: Database["public"]["Enums"]["board_post_status"]
          title: string
          type: Database["public"]["Enums"]["board_post_type"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          contact_note?: string | null
          created_at?: string
          description: string
          expires_at?: string
          id?: string
          is_resolved?: boolean
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["board_post_status"]
          title: string
          type?: Database["public"]["Enums"]["board_post_type"]
          updated_at?: string
        }
        Update: {
          author_id?: string
          contact_note?: string | null
          created_at?: string
          description?: string
          expires_at?: string
          id?: string
          is_resolved?: boolean
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["board_post_status"]
          title?: string
          type?: Database["public"]["Enums"]["board_post_type"]
          updated_at?: string
        }
        Relationships: []
      }
      complaints: {
        Row: {
          author_id: string
          created_at: string
          id: string
          is_anonymous: boolean
          manager_reply: string | null
          message: string
          replied_at: string | null
          replied_by: string | null
          status: Database["public"]["Enums"]["complaint_status"]
          subject: string
          type: Database["public"]["Enums"]["complaint_type"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          created_at?: string
          id?: string
          is_anonymous?: boolean
          manager_reply?: string | null
          message: string
          replied_at?: string | null
          replied_by?: string | null
          status?: Database["public"]["Enums"]["complaint_status"]
          subject: string
          type?: Database["public"]["Enums"]["complaint_type"]
          updated_at?: string
        }
        Update: {
          author_id?: string
          created_at?: string
          id?: string
          is_anonymous?: boolean
          manager_reply?: string | null
          message?: string
          replied_at?: string | null
          replied_by?: string | null
          status?: Database["public"]["Enums"]["complaint_status"]
          subject?: string
          type?: Database["public"]["Enums"]["complaint_type"]
          updated_at?: string
        }
        Relationships: []
      }
      device_tokens: {
        Row: {
          id: string
          platform: string
          profile_id: string
          token: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          platform?: string
          profile_id: string
          token: string
          updated_at?: string
        }
        Update: {
          id?: string
          platform?: string
          profile_id?: string
          token?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "device_tokens_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      emergency_contacts: {
        Row: {
          address: string | null
          category: string
          created_at: string
          id: string
          name_en: string
          name_gu: string
          name_hi: string
          phone: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          category: string
          created_at?: string
          id?: string
          name_en: string
          name_gu: string
          name_hi: string
          phone: string
          sort_order?: number
        }
        Update: {
          address?: string | null
          category?: string
          created_at?: string
          id?: string
          name_en?: string
          name_gu?: string
          name_hi?: string
          phone?: string
          sort_order?: number
        }
        Relationships: []
      }
      event_photos: {
        Row: {
          caption: string | null
          created_at: string
          event_id: string
          id: string
          is_public: boolean
          photo_url: string
          sort_order: number
          thumbnail_url: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          created_at?: string
          event_id: string
          id?: string
          is_public?: boolean
          photo_url: string
          sort_order?: number
          thumbnail_url: string
          uploaded_by?: string | null
        }
        Update: {
          caption?: string | null
          created_at?: string
          event_id?: string
          id?: string
          is_public?: boolean
          photo_url?: string
          sort_order?: number
          thumbnail_url?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_photos_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_reminders: {
        Row: {
          event_id: string
          sent_at: string
          window_key: string
        }
        ComputedFields: never
        Insert: {
          event_id: string
          sent_at?: string
          window_key: string
        }
        Update: {
          event_id?: string
          sent_at?: string
          window_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_reminders_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          cover_url: string | null
          created_at: string
          created_by: string | null
          description_en: string
          description_gu: string
          description_hi: string
          ends_at: string | null
          id: string
          is_public: boolean
          slug: string
          starts_at: string
          title_en: string
          title_gu: string
          title_hi: string
          updated_at: string
          venue: string
        }
        ComputedFields: never
        Insert: {
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          description_en?: string
          description_gu?: string
          description_hi?: string
          ends_at?: string | null
          id?: string
          is_public?: boolean
          slug: string
          starts_at: string
          title_en: string
          title_gu: string
          title_hi: string
          updated_at?: string
          venue: string
        }
        Update: {
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          description_en?: string
          description_gu?: string
          description_hi?: string
          ends_at?: string | null
          id?: string
          is_public?: boolean
          slug?: string
          starts_at?: string
          title_en?: string
          title_gu?: string
          title_hi?: string
          updated_at?: string
          venue?: string
        }
        Relationships: []
      }
      families: {
        Row: {
          code: string
          created_at: string
          head_profile_id: string | null
          id: string
          name: string
          status: Database["public"]["Enums"]["member_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          head_profile_id?: string | null
          id?: string
          name: string
          status?: Database["public"]["Enums"]["member_status"]
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          head_profile_id?: string | null
          id?: string
          name?: string
          status?: Database["public"]["Enums"]["member_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "families_head_profile_id_fkey"
            columns: ["head_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      family_edit_requests: {
        Row: {
          created_at: string
          family_id: string
          id: string
          note: string | null
          payload: NonNullable<Json>
          request_type: string
          requested_by: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          target_person_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          family_id: string
          id?: string
          note?: string | null
          payload?: NonNullable<Json>
          request_type: string
          requested_by: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          target_person_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          family_id?: string
          id?: string
          note?: string | null
          payload?: NonNullable<Json>
          request_type?: string
          requested_by?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          target_person_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "family_edit_requests_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "family_edit_requests_target_person_id_fkey"
            columns: ["target_person_id"]
            isOneToOne: false
            referencedRelation: "persons"
            referencedColumns: ["id"]
          },
        ]
      }
      firms: {
        Row: {
          address: string | null
          created_at: string
          firm_name: string
          firm_type: string
          id: string
          logo_url: string | null
          person_id: string
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          created_at?: string
          firm_name: string
          firm_type: string
          id?: string
          logo_url?: string | null
          person_id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          created_at?: string
          firm_name?: string
          firm_type?: string
          id?: string
          logo_url?: string | null
          person_id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "firms_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "persons"
            referencedColumns: ["id"]
          },
        ]
      }
      group_posts: {
        Row: {
          created_at: string
          group_id: string
          id: string
          is_public: boolean
          person_id: string
          post_title: string
          sort_order: number
          subgroup_id: string | null
          term_end: string | null
          term_start: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          group_id: string
          id?: string
          is_public?: boolean
          person_id: string
          post_title: string
          sort_order?: number
          subgroup_id?: string | null
          term_end?: string | null
          term_start?: string | null
        }
        Update: {
          created_at?: string
          group_id?: string
          id?: string
          is_public?: boolean
          person_id?: string
          post_title?: string
          sort_order?: number
          subgroup_id?: string | null
          term_end?: string | null
          term_start?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "group_posts_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_posts_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "persons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_posts_subgroup_id_fkey"
            columns: ["subgroup_id"]
            isOneToOne: false
            referencedRelation: "subgroups"
            referencedColumns: ["id"]
          },
        ]
      }
      groups: {
        Row: {
          id: string
          is_fixed: boolean
          name_en: string
          name_gu: string
          name_hi: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          id: string
          is_fixed?: boolean
          name_en: string
          name_gu: string
          name_hi: string
          sort_order?: number
        }
        Update: {
          id?: string
          is_fixed?: boolean
          name_en?: string
          name_gu?: string
          name_hi?: string
          sort_order?: number
        }
        Relationships: []
      }
      health_check: {
        Row: {
          checked_at: string
          id: number
          status: string
        }
        ComputedFields: never
        Insert: {
          checked_at?: string
          id?: number
          status?: string
        }
        Update: {
          checked_at?: string
          id?: number
          status?: string
        }
        Relationships: []
      }
      import_jobs: {
        Row: {
          created_at: string
          created_by: string
          created_persons: number
          error_report: NonNullable<Json>
          filename: string
          id: string
          skipped_rows: number
          total_rows: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          created_persons?: number
          error_report?: NonNullable<Json>
          filename: string
          id?: string
          skipped_rows?: number
          total_rows: number
        }
        Update: {
          created_at?: string
          created_by?: string
          created_persons?: number
          error_report?: NonNullable<Json>
          filename?: string
          id?: string
          skipped_rows?: number
          total_rows?: number
        }
        Relationships: []
      }
      notice_reads: {
        Row: {
          notice_id: string
          profile_id: string
          read_at: string
        }
        ComputedFields: never
        Insert: {
          notice_id: string
          profile_id: string
          read_at?: string
        }
        Update: {
          notice_id?: string
          profile_id?: string
          read_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "notice_reads_notice_id_fkey"
            columns: ["notice_id"]
            isOneToOne: false
            referencedRelation: "notices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notice_reads_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notices: {
        Row: {
          body_en: string
          body_gu: string
          body_hi: string
          created_at: string
          created_by: string | null
          expires_at: string | null
          id: string
          pinned: boolean
          title_en: string
          title_gu: string
          title_hi: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body_en: string
          body_gu: string
          body_hi: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          pinned?: boolean
          title_en: string
          title_gu: string
          title_hi: string
          updated_at?: string
        }
        Update: {
          body_en?: string
          body_gu?: string
          body_hi?: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          pinned?: boolean
          title_en?: string
          title_gu?: string
          title_hi?: string
          updated_at?: string
        }
        Relationships: []
      }
      pages: {
        Row: {
          body_en: string
          body_gu: string
          body_hi: string
          is_public: boolean
          slug: string
          title_en: string
          title_gu: string
          title_hi: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          body_en: string
          body_gu: string
          body_hi: string
          is_public?: boolean
          slug: string
          title_en: string
          title_gu: string
          title_hi: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          body_en?: string
          body_gu?: string
          body_hi?: string
          is_public?: boolean
          slug?: string
          title_en?: string
          title_gu?: string
          title_hi?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      person_contacts: {
        Row: {
          email: string | null
          hide_phone: boolean
          person_id: string
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          email?: string | null
          hide_phone?: boolean
          person_id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          email?: string | null
          hide_phone?: boolean
          person_id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "person_contacts_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: true
            referencedRelation: "persons"
            referencedColumns: ["id"]
          },
        ]
      }
      person_private: {
        Row: {
          address: string | null
          anniversary: string | null
          dob: string | null
          notes: string | null
          person_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          anniversary?: string | null
          dob?: string | null
          notes?: string | null
          person_id: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          anniversary?: string | null
          dob?: string | null
          notes?: string | null
          person_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "person_private_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: true
            referencedRelation: "persons"
            referencedColumns: ["id"]
          },
        ]
      }
      persons: {
        Row: {
          area: string | null
          blood_group: string | null
          claimed_profile_id: string | null
          created_at: string
          family_id: string
          father_id: string | null
          full_name: string
          full_name_local: string | null
          gender: Database["public"]["Enums"]["gender_type"] | null
          group_id: string | null
          id: string
          is_alive: boolean
          is_blood_donor: boolean
          mother_id: string | null
          occupation: string | null
          photo_url: string | null
          spouse_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area?: string | null
          blood_group?: string | null
          claimed_profile_id?: string | null
          created_at?: string
          family_id: string
          father_id?: string | null
          full_name: string
          full_name_local?: string | null
          gender?: Database["public"]["Enums"]["gender_type"] | null
          group_id?: string | null
          id?: string
          is_alive?: boolean
          is_blood_donor?: boolean
          mother_id?: string | null
          occupation?: string | null
          photo_url?: string | null
          spouse_id?: string | null
          updated_at?: string
        }
        Update: {
          area?: string | null
          blood_group?: string | null
          claimed_profile_id?: string | null
          created_at?: string
          family_id?: string
          father_id?: string | null
          full_name?: string
          full_name_local?: string | null
          gender?: Database["public"]["Enums"]["gender_type"] | null
          group_id?: string | null
          id?: string
          is_alive?: boolean
          is_blood_donor?: boolean
          mother_id?: string | null
          occupation?: string | null
          photo_url?: string | null
          spouse_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "persons_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "persons_father_id_fkey"
            columns: ["father_id"]
            isOneToOne: false
            referencedRelation: "persons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "persons_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "persons_mother_id_fkey"
            columns: ["mother_id"]
            isOneToOne: false
            referencedRelation: "persons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "persons_spouse_id_fkey"
            columns: ["spouse_id"]
            isOneToOne: false
            referencedRelation: "persons"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          family_id: string | null
          font_scale: string
          haptics_on: boolean
          id: string
          is_family_head: boolean
          language: Database["public"]["Enums"]["app_language"]
          must_change_password: boolean
          person_id: string | null
          reminders_on: boolean
          role: Database["public"]["Enums"]["app_role"]
          status: Database["public"]["Enums"]["member_status"]
          theme: Database["public"]["Enums"]["app_theme"]
          tour_seen: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          family_id?: string | null
          font_scale?: string
          haptics_on?: boolean
          id: string
          is_family_head?: boolean
          language?: Database["public"]["Enums"]["app_language"]
          must_change_password?: boolean
          person_id?: string | null
          reminders_on?: boolean
          role?: Database["public"]["Enums"]["app_role"]
          status?: Database["public"]["Enums"]["member_status"]
          theme?: Database["public"]["Enums"]["app_theme"]
          tour_seen?: boolean
          updated_at?: string
        }
        Update: {
          created_at?: string
          family_id?: string | null
          font_scale?: string
          haptics_on?: boolean
          id?: string
          is_family_head?: boolean
          language?: Database["public"]["Enums"]["app_language"]
          must_change_password?: boolean
          person_id?: string | null
          reminders_on?: boolean
          role?: Database["public"]["Enums"]["app_role"]
          status?: Database["public"]["Enums"]["member_status"]
          theme?: Database["public"]["Enums"]["app_theme"]
          tour_seen?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: true
            referencedRelation: "persons"
            referencedColumns: ["id"]
          },
        ]
      }
      quick_links: {
        Row: {
          category: string
          created_at: string
          id: string
          is_active: boolean
          sort_order: number
          title_en: string
          title_gu: string
          title_hi: string
          url: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          id?: string
          is_active?: boolean
          sort_order?: number
          title_en: string
          title_gu: string
          title_hi: string
          url: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          is_active?: boolean
          sort_order?: number
          title_en?: string
          title_gu?: string
          title_hi?: string
          url?: string
        }
        Relationships: []
      }
      staff_invites: {
        Row: {
          code_hash: string
          created_at: string
          created_by: string
          expires_at: string
          id: string
          max_uses: number
          note: string | null
          revoked_at: string | null
          target_role: Database["public"]["Enums"]["app_role"]
          used_at: string | null
          used_by: string | null
        }
        ComputedFields: never
        Insert: {
          code_hash: string
          created_at?: string
          created_by: string
          expires_at?: string
          id?: string
          max_uses?: number
          note?: string | null
          revoked_at?: string | null
          target_role?: Database["public"]["Enums"]["app_role"]
          used_at?: string | null
          used_by?: string | null
        }
        Update: {
          code_hash?: string
          created_at?: string
          created_by?: string
          expires_at?: string
          id?: string
          max_uses?: number
          note?: string | null
          revoked_at?: string | null
          target_role?: Database["public"]["Enums"]["app_role"]
          used_at?: string | null
          used_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "staff_invites_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_invites_used_by_fkey"
            columns: ["used_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      subgroup_members: {
        Row: {
          created_at: string
          person_id: string
          role_title: string | null
          subgroup_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          person_id: string
          role_title?: string | null
          subgroup_id: string
        }
        Update: {
          created_at?: string
          person_id?: string
          role_title?: string | null
          subgroup_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subgroup_members_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "persons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subgroup_members_subgroup_id_fkey"
            columns: ["subgroup_id"]
            isOneToOne: false
            referencedRelation: "subgroups"
            referencedColumns: ["id"]
          },
        ]
      }
      subgroups: {
        Row: {
          created_at: string
          group_id: string
          id: string
          name_en: string
          name_gu: string
          name_hi: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          group_id: string
          id?: string
          name_en: string
          name_gu: string
          name_hi: string
        }
        Update: {
          created_at?: string
          group_id?: string
          id?: string
          name_en?: string
          name_gu?: string
          name_hi?: string
        }
        Relationships: [
          {
            foreignKeyName: "subgroups_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      wadi_dates: {
        Row: {
          date: string
          event_name: string | null
          reason: string | null
          status: Database["public"]["Enums"]["wadi_status"]
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          date: string
          event_name?: string | null
          reason?: string | null
          status?: Database["public"]["Enums"]["wadi_status"]
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          date?: string
          event_name?: string | null
          reason?: string | null
          status?: Database["public"]["Enums"]["wadi_status"]
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_family_person: {
        Args: {
          p_address?: string
          p_anniversary?: string
          p_area?: string
          p_blood_group?: string
          p_dob?: string
          p_email?: string
          p_family_id: string
          p_father_id?: string
          p_full_name: string
          p_full_name_local?: string
          p_gender?: Database["public"]["Enums"]["gender_type"]
          p_hide_phone?: boolean
          p_is_blood_donor?: boolean
          p_mother_id?: string
          p_notes?: string
          p_occupation?: string
          p_phone?: string
          p_spouse_id?: string
        }
        Returns: Json
      }
      admin_bulk_import_persons: {
        Args: { p_dry_run?: boolean; p_filename: string; p_rows: Json }
        Returns: Json
      }
      admin_dashboard_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_merge_persons: {
        Args: { p_source_person_id: string; p_target_person_id: string }
        Returns: Json
      }
      admin_set_role: {
        Args: {
          p_profile_id: string
          p_role: Database["public"]["Enums"]["app_role"]
        }
        Returns: Json
      }
      admin_set_status: {
        Args: {
          p_profile_id: string
          p_status: Database["public"]["Enums"]["member_status"]
        }
        Returns: Json
      }
      approve_member: { Args: { p_profile_id: string }; Returns: Json }
      claim_imported_person_by_phone: {
        Args: { p_phone: string }
        Returns: Json
      }
      complete_password_change: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      create_family_signup: {
        Args: {
          p_email?: string
          p_family_name: string
          p_full_name: string
          p_full_name_local?: string
          p_gender?: Database["public"]["Enums"]["gender_type"]
          p_phone: string
        }
        Returns: Json
      }
      create_staff_invite: {
        Args: { p_expires_hours?: number; p_note?: string }
        Returns: Json
      }
      detect_duplicate_persons: {
        Args: { p_full_name: string; p_phone?: string }
        Returns: {
          family_id: string
          full_name: string
          name_similarity: number
          person_id: string
          phone_match: boolean
        }[]
      }
      get_notice_read_stats: {
        Args: { p_notice_id: string }
        Returns: {
          read_percent: number
          total_approved_members: number
          total_reads: number
        }[]
      }
      get_public_committee: {
        Args: Record<PropertyKey, never>
        Returns: {
          group_id: string
          group_name_en: string
          group_name_gu: string
          group_name_hi: string
          id: string
          person_name: string
          post_title: string
          sort_order: number
          term_end: string
          term_start: string
        }[]
      }
      get_upcoming_celebrations: {
        Args: { p_days?: number }
        Returns: {
          celebration_type: string
          days_until: number
          family_id: string
          full_name: string
          full_name_local: string
          month_day: string
          person_id: string
        }[]
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_approved: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_manager_or_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_my_family_head: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_staff_account: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_staff_mfa_satisfied: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      issue_member_qr_token: { Args: Record<PropertyKey, never>; Returns: Json }
      join_family: {
        Args: {
          p_email?: string
          p_family_code: string
          p_full_name: string
          p_full_name_local?: string
          p_gender?: Database["public"]["Enums"]["gender_type"]
          p_phone: string
        }
        Returns: Json
      }
      mark_tour_seen: { Args: Record<PropertyKey, never>; Returns: undefined }
      my_family_id: { Args: Record<PropertyKey, never>; Returns: string }
      my_role: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Enums"]["app_role"]
      }
      normalize_phone: { Args: { p_raw: string }; Returns: string }
      redeem_staff_code: { Args: { p_code: string }; Returns: Json }
      reject_member: { Args: { p_profile_id: string }; Returns: Json }
      review_family_edit_request: {
        Args: { p_approve: boolean; p_request_id: string }
        Returns: Json
      }
      revoke_staff_invite: { Args: { p_invite_id: string }; Returns: Json }
      search_all: {
        Args: { p_limit?: number; p_query: string }
        Returns: {
          entity_id: string
          entity_type: string
          meta: string
          score: number
          subtitle: string
          title: string
        }[]
      }
      staff_assign_person_group: {
        Args: { p_group_id: string; p_person_id: string }
        Returns: Json
      }
      staff_list_complaints: {
        Args: { p_limit?: number }
        Returns: {
          author_name: string
          created_at: string
          id: string
          is_anonymous: boolean
          manager_reply: string
          message: string
          replied_at: string
          status: Database["public"]["Enums"]["complaint_status"]
          subject: string
          type: Database["public"]["Enums"]["complaint_type"]
        }[]
      }
      staff_reply_complaint: {
        Args: {
          p_complaint_id: string
          p_reply?: string
          p_status: Database["public"]["Enums"]["complaint_status"]
        }
        Returns: Json
      }
      verify_member_token: { Args: { p_token: string }; Returns: Json }
    }
    Enums: {
      app_language: "en" | "gu" | "hi"
      app_role: "user" | "manager" | "admin"
      app_theme: "light" | "dark" | "system"
      board_post_status: "pending" | "approved" | "rejected"
      board_post_type: "lost" | "found" | "help"
      complaint_status: "open" | "in_review" | "resolved"
      complaint_type: "complaint" | "feedback" | "suggestion"
      gender_type: "male" | "female" | "other"
      member_status: "pending" | "approved" | "rejected" | "suspended"
      wadi_status: "free" | "booked" | "unavailable"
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      app_language: ["en", "gu", "hi"],
      app_role: ["user", "manager", "admin"],
      app_theme: ["light", "dark", "system"],
      board_post_status: ["pending", "approved", "rejected"],
      board_post_type: ["lost", "found", "help"],
      complaint_status: ["open", "in_review", "resolved"],
      complaint_type: ["complaint", "feedback", "suggestion"],
      gender_type: ["male", "female", "other"],
      member_status: ["pending", "approved", "rejected", "suspended"],
      wadi_status: ["free", "booked", "unavailable"],
    },
  },
} as const
