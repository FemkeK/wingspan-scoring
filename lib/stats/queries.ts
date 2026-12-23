import type { SupabaseClient } from "@supabase/supabase-js";
import { fillBlankScores } from "@/lib/stats/aggregate";
import { fetchAllRows } from "@/lib/supabase/fetchAll";
import type { Database } from "@/lib/types/database";
import type { ScoreDetailRow } from "@/lib/types/domain";

export type ScoreDetailsViewRow = Database["public"]["Views"]["score_details"]["Row"];

export function toScoreDetailRow(row: ScoreDetailsViewRow): ScoreDetailRow {
  return {
    scoreId: row.score_id,
    gameId: row.game_id,
    playedOn: row.played_on,
    playedYear: row.played_year,
    playedMonth: row.played_month,
    expansions: {
      europe: row.uses_europe,
      oceania: row.uses_oceania,
      asia: row.uses_asia,
      americas: row.uses_americas,
    },
    playerId: row.player_id,
    playerName: row.player_name,
    values: {
      birds: row.birds ?? undefined,
      bonus_cards: row.bonus_cards ?? undefined,
      round_goals: row.round_goals ?? undefined,
      eggs: row.eggs ?? undefined,
      food_on_cards: row.food_on_cards ?? undefined,
      tucked_cards: row.tucked_cards ?? undefined,
      nectar: row.nectar ?? undefined,
      duet_group: row.duet_group ?? undefined,
      hummingbird_track: row.hummingbird_track ?? undefined,
    },
    total: row.total,
    startingPlayerId: row.starting_player_id,
  };
}

export async function getAllScoreDetails(
  supabase: SupabaseClient<Database>,
): Promise<ScoreDetailRow[]> {
  const rows = await fetchAllRows((from, to) =>
    supabase.from("score_details").select("*").order("score_id").range(from, to),
  ).catch(() => []);

  return fillBlankScores(rows.map(toScoreDetailRow));
}
