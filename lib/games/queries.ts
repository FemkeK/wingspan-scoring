import type { SupabaseClient } from "@supabase/supabase-js";
import { fetchAllRows } from "@/lib/supabase/fetchAll";
import type { Database } from "@/lib/types/database";
import type { ExpansionFlags, GameDetail, GameSummary, PlayerScore } from "@/lib/types/domain";

type ScoreDetailRow = Database["public"]["Views"]["score_details"]["Row"];

function toExpansionFlags(row: {
  uses_europe: boolean;
  uses_oceania: boolean;
  uses_asia: boolean;
  uses_americas: boolean;
}): ExpansionFlags {
  return {
    europe: row.uses_europe,
    oceania: row.uses_oceania,
    asia: row.uses_asia,
    americas: row.uses_americas,
  };
}

export async function getGameSummaries(
  supabase: SupabaseClient<Database>,
): Promise<GameSummary[]> {
  const rows: ScoreDetailRow[] = await fetchAllRows((from, to) =>
    supabase
      .from("score_details")
      .select("*")
      .order("played_on", { ascending: false })
      .order("score_id")
      .range(from, to),
  ).catch(() => []);
  const byGame = new Map<string, ScoreDetailRow[]>();
  for (const row of rows) {
    const list = byGame.get(row.game_id) ?? [];
    list.push(row);
    byGame.set(row.game_id, list);
  }

  return Array.from(byGame.values())
    .map((gameRows) => {
      const first = gameRows[0];
      return {
        id: first.game_id,
        playedOn: first.played_on,
        expansions: toExpansionFlags(first),
        playerCount: gameRows.length,
        players: gameRows.map((r) => ({ id: r.player_id, name: r.player_name })),
        topTotal: Math.max(...gameRows.map((r) => r.total)),
      };
    })
    .sort((a, b) => (a.playedOn < b.playedOn ? 1 : -1));
}

export async function getGameDetail(
  supabase: SupabaseClient<Database>,
  gameId: string,
): Promise<GameDetail | null> {
  const { data: gameRow } = await supabase
    .from("games")
    .select(
      "id, played_on, notes, uses_europe, uses_oceania, uses_asia, uses_americas, starting_player_id",
    )
    .eq("id", gameId)
    .maybeSingle();

  if (!gameRow) return null;

  const { data: scoreRows } = await supabase
    .from("score_details")
    .select("*")
    .eq("game_id", gameId);

  const scores: PlayerScore[] = ((scoreRows ?? []) as ScoreDetailRow[]).map((row) => ({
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
  }));

  return {
    id: gameRow.id,
    playedOn: gameRow.played_on,
    notes: gameRow.notes,
    expansions: toExpansionFlags(gameRow),
    startingPlayerId: gameRow.starting_player_id,
    scores,
  };
}
