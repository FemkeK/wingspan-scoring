"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createGameRpc } from "@/lib/supabase/createGame";
import {
  gameInputSchema,
  newGameSchema,
  toCreateParams,
  toRpcParams,
  type GameInput,
} from "@/lib/validation/gameInput";

export type { GameInput };

export async function createGame(
  input: GameInput,
): Promise<{ error?: string }> {
  const parsed = newGameSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "invalid" };
  }

  const supabase = await createClient();
  const { data, error } = await createGameRpc(supabase, toCreateParams(parsed.data));

  if (error) {
    console.error("createGame failed:", error);
    return { error: "saveFailed" };
  }

  revalidatePath("/games");
  revalidatePath("/");
  redirect(`/games/${data}`);
}

export async function updateGame(
  gameId: string,
  input: GameInput,
): Promise<{ error?: string }> {
  const parsed = gameInputSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "invalid" };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("update_game_with_scores", {
    p_game_id: gameId,
    ...toRpcParams(parsed.data),
  });

  if (error) {
    console.error("updateGame failed:", error);
    return { error: "saveFailed" };
  }

  revalidatePath("/games");
  revalidatePath(`/games/${gameId}`);
  revalidatePath("/");
  redirect(`/games/${gameId}`);
}

export async function deleteGame(gameId: string): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.from("games").delete().eq("id", gameId);

  if (error) {
    console.error("deleteGame failed:", error);
    return { error: "deleteFailed" };
  }

  revalidatePath("/games");
  revalidatePath("/");
  redirect("/games");
}
