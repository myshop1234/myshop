/**
 * Supabase database types.
 * Tables: operators, pos_cards, charge_limits, charge_overrides, charge_alerts, ledger
 */
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      operators: {
        Row: {
          id: string;
          pin_hash: string;
          name: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          pin_hash: string;
          name: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          pin_hash?: string;
          name?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      pos_cards: {
        Row: {
          id: string;
          brand: string;
          last4: string;
          customer_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          brand: string;
          last4: string;
          customer_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          brand?: string;
          last4?: string;
          customer_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      charge_limits: {
        Row: {
          id: string;
          card_id: string;
          daily_limit_iqd: number;
          single_txn_limit_iqd: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          card_id: string;
          daily_limit_iqd: number;
          single_txn_limit_iqd: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          card_id?: string;
          daily_limit_iqd?: number;
          single_txn_limit_iqd?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      ledger: {
        Row: {
          id: string;
          charge_id: string;
          card_id: string;
          amount_iqd: number;
          status: "pending" | "completed" | "failed";
          operator_id: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          charge_id: string;
          card_id: string;
          amount_iqd: number;
          status?: "pending" | "completed" | "failed";
          operator_id: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          charge_id?: string;
          card_id?: string;
          amount_iqd?: number;
          status?: "pending" | "completed" | "failed";
          operator_id?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      charge_overrides: {
        Row: {
          id: string;
          charge_id: string;
          ledger_id: string;
          operator_id: string;
          reason: string;
          approved_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          charge_id: string;
          ledger_id: string;
          operator_id: string;
          reason: string;
          approved_at: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          charge_id?: string;
          ledger_id?: string;
          operator_id?: string;
          reason?: string;
          approved_at?: string;
          created_at?: string;
        };
      };
      customers: {
        Row: {
          id: string;
          name: string;
          type: "STANDARD" | "TRUSTED";
          status: "ACTIVE" | "FROZEN";
          hard_limit_iqd: number;
          current_balance_iqd: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          type: "STANDARD" | "TRUSTED";
          status?: "ACTIVE" | "FROZEN";
          hard_limit_iqd?: number;
          current_balance_iqd?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          type?: "STANDARD" | "TRUSTED";
          status?: "ACTIVE" | "FROZEN";
          hard_limit_iqd?: number;
          current_balance_iqd?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      customer_cards: {
        Row: {
          id: string;
          customer_id: string;
          brand: string;
          last4: string;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          customer_id: string;
          brand: string;
          last4: string;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          customer_id?: string;
          brand?: string;
          last4?: string;
          is_active?: boolean;
          created_at?: string;
        };
      };
      overrides: {
        Row: {
          id: string;
          customer_id: string;
          extra_limit_iqd: number;
          ends_at: string;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          customer_id: string;
          extra_limit_iqd: number;
          ends_at: string;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          customer_id?: string;
          extra_limit_iqd?: number;
          ends_at?: string;
          is_active?: boolean;
          created_at?: string;
        };
      };
      ledger_entries: {
        Row: {
          id: string;
          customer_id: string;
          amount_iqd: number;
          status: "pending" | "completed" | "failed";
          created_at: string;
        };
        Insert: {
          id?: string;
          customer_id: string;
          amount_iqd: number;
          status?: "pending" | "completed" | "failed";
          created_at?: string;
        };
        Update: {
          id?: string;
          customer_id?: string;
          amount_iqd?: number;
          status?: "pending" | "completed" | "failed";
          created_at?: string;
        };
      };
      alerts: {
        Row: {
          id: string;
          customer_id: string;
          level: string;
          usage_percent: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          customer_id: string;
          level: string;
          usage_percent: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          customer_id?: string;
          level?: string;
          usage_percent?: number;
          created_at?: string;
        };
      };
      charge_alerts: {
        Row: {
          id: string;
          charge_id: string;
          ledger_id: string;
          alert_type: string;
          message: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          charge_id: string;
          ledger_id: string;
          alert_type: string;
          message: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          charge_id?: string;
          ledger_id?: string;
          alert_type?: string;
          message?: string;
          created_at?: string;
        };
      };
    };
  };
}
