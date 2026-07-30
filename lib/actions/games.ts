"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const scoreValueSchema = z.number().int().min(0, "invalid").max(999, "invalid").optional();

const scoreValuesSchema = z.object({
  birds: scoreValueSchema,
  bonus_cards: scoreValueSchema,
  round_goals: scoreValueSchema,
  eggs: scoreValueSchema,
  food_on_cards: scoreValueSchema,
  tucked_cards: scoreValueSchema,
  nectar: scoreValueSchema,
  duet_group: scoreValueSchema,
  hummingbird_track: scoreValueSchema,
});

const expansionsSchema = z
  .object({
    europe: z.boolean(),
    oceania: z.boolean(),
    asia: z.boolean(),
    americas: z.boolean(),
  })
  .refine((e) => e.europe || e.oceania || e.asia || e.americas, {
    message: "expansionsRequired",
  });

const gameInputSchema = z
  .object({
    playedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "invalidDate"),
    expansions: expansionsSchema,
    notes: z.string().trim().max(2000, "notesTooLong").nullable(),
    startingPlayerId: z.string().uuid("invalid").nullable(),
    scores: z
      .array(
        z.object({
          playerId: z.string().uuid("invalid"),
          values: scoreValuesSchema,
        }),
      )
      .min(2, "selectPlayers"),
  })
  .refine(
    (data) =>
      data.startingPlayerId === null ||
      data.scores.some((s) => s.playerId === data.startingPlayerId),
    { message: "invalidStartingPlayer" },
  );

export type GameInput = z.infer<typeof gameInputSchema>;

function toRpcScores(scores: GameInput["scores"]) {
  return scores.map((s) => ({ player_id: s.playerId, ...s.values }));
}

export async function createGame(
  input: GameInput,
): Promise<{ error?: string }> {
  const parsed = gameInputSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "invalid" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_game_with_scores", {
    p_played_on: parsed.data.playedOn,
    p_uses_europe: parsed.data.expansions.europe,
    p_uses_oceania: parsed.data.expansions.oceania,
    p_uses_asia: parsed.data.expansions.asia,
    p_uses_americas: parsed.data.expansions.americas,
    p_notes: parsed.data.notes,
    p_starting_player_id: parsed.data.startingPlayerId,
    p_scores: toRpcScores(parsed.data.scores),
  });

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
    p_played_on: parsed.data.playedOn,
    p_uses_europe: parsed.data.expansions.europe,
    p_uses_oceania: parsed.data.expansions.oceania,
    p_uses_asia: parsed.data.expansions.asia,
    p_uses_americas: parsed.data.expansions.americas,
    p_notes: parsed.data.notes,
    p_starting_player_id: parsed.data.startingPlayerId,
    p_scores: toRpcScores(parsed.data.scores),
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
