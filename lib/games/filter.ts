import type { Expansion, GameSummary } from "@/lib/types/domain";

/** Games with this player (empty: anyone) that used all the given expansions. */
export function filterGames(
  games: GameSummary[],
  playerId: string,
  expansions: Expansion[],
): GameSummary[] {
  return games.filter(
    (game) =>
      (playerId === "" || game.players.some((p) => p.id === playerId)) &&
      expansions.every((key) => game.expansions[key]),
  );
}
