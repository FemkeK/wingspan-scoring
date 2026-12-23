// Hand-maintained to match supabase/migrations/0001_init.sql.
// Once the project is linked to a real Supabase project, regenerate with:
//   npx supabase gen types typescript --linked > lib/types/database.ts

export type Database = {
  public: {
    Tables: {
      players: {
        Row: {
          id: string;
          name: string;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          is_active?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      games: {
        Row: {
          id: string;
          played_on: string;
          uses_europe: boolean;
          uses_oceania: boolean;
          uses_asia: boolean;
          uses_americas: boolean;
          notes: string | null;
          starting_player_id: string | null;
          client_id: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          played_on: string;
          uses_europe?: boolean;
          uses_oceania?: boolean;
          uses_asia?: boolean;
          uses_americas?: boolean;
          notes?: string | null;
          starting_player_id?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          played_on?: string;
          uses_europe?: boolean;
          uses_oceania?: boolean;
          uses_asia?: boolean;
          uses_americas?: boolean;
          notes?: string | null;
          starting_player_id?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      game_scores: {
        Row: {
          id: string;
          game_id: string;
          player_id: string;
          birds: number | null;
          bonus_cards: number | null;
          round_goals: number | null;
          eggs: number | null;
          food_on_cards: number | null;
          tucked_cards: number | null;
          nectar: number | null;
          duet_group: number | null;
          hummingbird_track: number | null;
          total: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          game_id: string;
          player_id: string;
          birds?: number | null;
          bonus_cards?: number | null;
          round_goals?: number | null;
          eggs?: number | null;
          food_on_cards?: number | null;
          tucked_cards?: number | null;
          nectar?: number | null;
          duet_group?: number | null;
          hummingbird_track?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          game_id?: string;
          player_id?: string;
          birds?: number | null;
          bonus_cards?: number | null;
          round_goals?: number | null;
          eggs?: number | null;
          food_on_cards?: number | null;
          tucked_cards?: number | null;
          nectar?: number | null;
          duet_group?: number | null;
          hummingbird_track?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      score_details: {
        Row: {
          score_id: string;
          game_id: string;
          played_on: string;
          played_year: number;
          played_month: number;
          uses_europe: boolean;
          uses_oceania: boolean;
          uses_asia: boolean;
          uses_americas: boolean;
          player_id: string;
          player_name: string;
          birds: number | null;
          bonus_cards: number | null;
          round_goals: number | null;
          eggs: number | null;
          food_on_cards: number | null;
          tucked_cards: number | null;
          nectar: number | null;
          duet_group: number | null;
          hummingbird_track: number | null;
          total: number;
          starting_player_id: string | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      create_game_with_scores: {
        Args: {
          p_played_on: string;
          p_uses_europe: boolean;
          p_uses_oceania: boolean;
          p_uses_asia: boolean;
          p_uses_americas: boolean;
          p_notes: string | null;
          p_starting_player_id: string | null;
          p_scores: unknown;
          p_client_id?: string;
        };
        Returns: string;
      };
      update_game_with_scores: {
        Args: {
          p_game_id: string;
          p_played_on: string;
          p_uses_europe: boolean;
          p_uses_oceania: boolean;
          p_uses_asia: boolean;
          p_uses_americas: boolean;
          p_notes: string | null;
          p_starting_player_id: string | null;
          p_scores: unknown;
        };
        Returns: undefined;
      };
    };
  };
};
