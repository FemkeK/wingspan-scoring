import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/types/database";

type CreateParams = Database["public"]["Functions"]["create_game_with_scores"]["Args"];

/** Calls create_game_with_scores. Until migration 0003 has been run the database
 * does not know p_client_id (error PGRST202), so save without it rather than
 * fail. Duplicate protection only works once the migration is in place. */
export async function createGameRpc(supabase: SupabaseClient<Database>, params: CreateParams) {
  const result = await supabase.rpc("create_game_with_scores", params);
  if (result.error?.code !== "PGRST202" || !params.p_client_id) return result;

  console.warn("Run supabase/migrations/0003_client_id.sql to prevent duplicate games.");
  const withoutClientId = { ...params };
  delete withoutClientId.p_client_id;
  return supabase.rpc("create_game_with_scores", withoutClientId);
}
