export type Expansion = "europe" | "oceania" | "asia" | "americas";

export type ScoreCategoryKey =
  | "birds"
  | "bonus_cards"
  | "round_goals"
  | "eggs"
  | "food_on_cards"
  | "tucked_cards"
  | "nectar"
  | "duet_group"
  | "hummingbird_track";

export type ExpansionFlags = Record<Expansion, boolean>;

export type ScoreValues = Partial<Record<ScoreCategoryKey, number>>;

export interface Player {
  id: string;
  name: string;
  isActive: boolean;
}

export interface GameSummary {
  id: string;
  playedOn: string;
  expansions: ExpansionFlags;
  playerCount: number;
  players: { id: string; name: string }[];
  topTotal: number;
}

export interface PlayerScore {
  playerId: string;
  playerName: string;
  values: ScoreValues;
  total: number;
}

export interface GameDetail {
  id: string;
  playedOn: string;
  notes: string | null;
  expansions: ExpansionFlags;
  startingPlayerId: string | null;
  scores: PlayerScore[];
}

export interface ScoreDetailRow {
  scoreId: string;
  gameId: string;
  playedOn: string;
  playedYear: number;
  playedMonth: number;
  expansions: ExpansionFlags;
  playerId: string;
  playerName: string;
  values: ScoreValues;
  total: number;
  startingPlayerId: string | null;
}
