import { getDb, MIRROR_STORE, type MirrorSnapshot } from "@/lib/offline/db";
import { toScoreDetailRow, type ScoreDetailsViewRow } from "@/lib/stats/queries";
import { createClient } from "@/lib/supabase/client";

/** How many games are kept on the device for reading while offline. */
export const OFFLINE_GAME_LIMIT = 200;
const ROW_LIMIT = 1000;
const KEY = "snapshot";

/** Keeps whole games only: the newest `limit`, without a game that was cut in
 * half by the row limit. Expects rows ordered newest first, grouped by game. */
export function trimToGames(
  rows: ScoreDetailsViewRow[],
  limit = OFFLINE_GAME_LIMIT,
  rowLimit = ROW_LIMIT,
): ScoreDetailsViewRow[] {
  const gameIds = [...new Set(rows.map((r) => r.game_id))];
  if (rows.length >= rowLimit) gameIds.pop();
  const keep = new Set(gameIds.slice(0, limit));
  return rows.filter((r) => keep.has(r.game_id));
}

export async function refreshMirror(): Promise<void> {
  const supabase = createClient();

  // Without a session row level security returns empty lists rather than an
  // error, which would wipe a good local copy.
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) return;

  const [players, scores, games] = await Promise.all([
    supabase.from("players").select("id, name, is_active").order("name"),
    supabase
      .from("score_details")
      .select("*")
      .order("played_on", { ascending: false })
      .order("game_id")
      .limit(ROW_LIMIT),
    supabase
      .from("games")
      .select("id, notes")
      .not("notes", "is", null)
      .order("played_on", { ascending: false })
      .limit(OFFLINE_GAME_LIMIT),
  ]);
  if (players.error || scores.error || games.error) return;

  const snapshot: MirrorSnapshot = {
    syncedAt: new Date().toISOString(),
    players: players.data.map((p) => ({ id: p.id, name: p.name, isActive: p.is_active })),
    rows: trimToGames(scores.data).map(toScoreDetailRow),
    notes: Object.fromEntries(games.data.map((g) => [g.id, g.notes ?? ""])),
  };

  const db = await getDb();
  await db.put(MIRROR_STORE, snapshot, KEY);
}

export async function readMirror(): Promise<MirrorSnapshot | undefined> {
  const db = await getDb();
  return db.get(MIRROR_STORE, KEY);
}

export async function clearMirror(): Promise<void> {
  const db = await getDb();
  await db.delete(MIRROR_STORE, KEY);
}
