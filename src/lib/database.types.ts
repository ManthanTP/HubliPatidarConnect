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
      health_check: {
        Row: {
          id: number;
          status: string;
          checked_at: string;
        };
        Insert: {
          id?: number;
          status?: string;
          checked_at?: string;
        };
        Update: {
          id?: number;
          status?: string;
          checked_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      app_role: 'user' | 'manager' | 'admin';
      member_status: 'pending' | 'approved' | 'rejected' | 'suspended';
      gender_type: 'male' | 'female' | 'other';
      wadi_status: 'free' | 'booked' | 'unavailable';
      complaint_type: 'complaint' | 'feedback' | 'suggestion';
      complaint_status: 'open' | 'in_review' | 'resolved';
      board_post_type: 'lost' | 'found' | 'help';
      board_post_status: 'pending' | 'approved' | 'rejected';
      app_language: 'en' | 'gu' | 'hi';
      app_theme: 'light' | 'dark' | 'system';
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
