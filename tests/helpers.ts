import type { ScoreDetailRow } from "@/lib/types/domain";

/** One score row; pass only what the test is about. */
export function row(
  gameId: string,
  playerId: string,
  total: number,
  extra: Partial<ScoreDetailRow> = {},
): ScoreDetailRow {
  const playedOn = extra.playedOn ?? "2026-05-10";
  return {
    scoreId: `${gameId}-${playerId}`,
    gameId,
    playedOn,
    playedYear: Number(playedOn.slice(0, 4)),
    playedMonth: Number(playedOn.slice(5, 7)),
    expansions: { europe: true, oceania: false, asia: false, americas: false },
    playerId,
    playerName: playerId.toUpperCase(),
    values: { birds: total },
    total,
    startingPlayerId: null,
    ...extra,
  };
}
