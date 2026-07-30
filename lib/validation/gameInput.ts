import { z } from "zod";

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

export const gameInputSchema = z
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

export function toRpcScores(scores: GameInput["scores"]) {
  return scores.map((s) => ({ player_id: s.playerId, ...s.values }));
}

/** Builds the exact parameter object expected by the create/update_game_with_scores
 * RPCs, shared by the online Server Action path and the offline sync-flush path so
 * both call the database the same way. */
export function toRpcParams(input: GameInput) {
  return {
    p_played_on: input.playedOn,
    p_uses_europe: input.expansions.europe,
    p_uses_oceania: input.expansions.oceania,
    p_uses_asia: input.expansions.asia,
    p_uses_americas: input.expansions.americas,
    p_notes: input.notes,
    p_starting_player_id: input.startingPlayerId,
    p_scores: toRpcScores(input.scores),
  };
}
