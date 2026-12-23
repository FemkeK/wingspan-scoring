import { visibleCategories } from "@/lib/constants/categories";
import type { ScoreCategoryKey, ScoreDetailRow } from "@/lib/types/domain";

export interface CategoryStat {
  key: ScoreCategoryKey;
  average: number;
  high: number;
  highPlayerName: string | null;
  sampleSize: number;
}

export interface PlayerStat {
  playerId: string;
  playerName: string;
  gamesPlayed: number;
  wins: number;
  avgTotal: number;
  highTotal: number;
}

export interface PeriodBest {
  year: number;
  month?: number;
  value: number;
  playerName?: string;
}

export function computeCategoryStats(
  rows: ScoreDetailRow[],
  categories: ScoreCategoryKey[],
): CategoryStat[] {
  return categories.map((key) => {
    const withValue = rows.filter((r) => r.values[key] !== undefined);
    if (withValue.length === 0) {
      return { key, average: 0, high: 0, highPlayerName: null, sampleSize: 0 };
    }
    const sum = withValue.reduce((acc, r) => acc + (r.values[key] ?? 0), 0);
    const highRow = withValue.reduce((best, r) =>
      (r.values[key] ?? 0) > (best.values[key] ?? 0) ? r : best,
    );
    return {
      key,
      average: sum / withValue.length,
      high: highRow.values[key] ?? 0,
      highPlayerName: highRow.playerName,
      sampleSize: withValue.length,
    };
  });
}

export interface PlayerBreakdownRow {
  key: ScoreCategoryKey | "total";
  high: number;
  low: number;
  sum: number;
  average: number;
  sampleSize: number;
}

export function computePlayerBreakdown(
  rows: ScoreDetailRow[],
  playerId: string,
  categories: ScoreCategoryKey[],
): PlayerBreakdownRow[] {
  const playerRows = rows.filter((r) => r.playerId === playerId);

  const totalRow: PlayerBreakdownRow =
    playerRows.length === 0
      ? { key: "total", high: 0, low: 0, sum: 0, average: 0, sampleSize: 0 }
      : {
          key: "total",
          high: Math.max(...playerRows.map((r) => r.total)),
          low: Math.min(...playerRows.map((r) => r.total)),
          sum: playerRows.reduce((sum, r) => sum + r.total, 0),
          average: playerRows.reduce((sum, r) => sum + r.total, 0) / playerRows.length,
          sampleSize: playerRows.length,
        };

  const categoryRows = categories.map((key) => {
    const withValue = playerRows.filter((r) => r.values[key] !== undefined);
    if (withValue.length === 0) {
      return { key, high: 0, low: 0, sum: 0, average: 0, sampleSize: 0 };
    }
    const values = withValue.map((r) => r.values[key] ?? 0);
    const sum = values.reduce((a, b) => a + b, 0);
    return {
      key,
      high: Math.max(...values),
      low: Math.min(...values),
      sum,
      average: sum / values.length,
      sampleSize: withValue.length,
    };
  });

  return [totalRow, ...categoryRows];
}

export interface StartingPlayerStats {
  gamesWithStartingPlayer: number;
  startingPlayerWins: number;
  winRate: number;
}

export function computeStartingPlayerAdvantage(rows: ScoreDetailRow[]): StartingPlayerStats {
  const byGame = new Map<string, ScoreDetailRow[]>();
  for (const row of rows) {
    const list = byGame.get(row.gameId) ?? [];
    list.push(row);
    byGame.set(row.gameId, list);
  }

  let gamesWithStartingPlayer = 0;
  let startingPlayerWins = 0;

  for (const gameRows of byGame.values()) {
    const startingPlayerId = gameRows[0].startingPlayerId;
    if (!startingPlayerId) continue;

    gamesWithStartingPlayer++;
    const maxTotal = Math.max(...gameRows.map((r) => r.total));
    const winners = gameRows.filter((r) => r.total === maxTotal).map((r) => r.playerId);
    if (winners.includes(startingPlayerId)) {
      startingPlayerWins++;
    }
  }

  return {
    gamesWithStartingPlayer,
    startingPlayerWins,
    winRate: gamesWithStartingPlayer > 0 ? startingPlayerWins / gamesWithStartingPlayer : 0,
  };
}

export function computeWinCounts(rows: ScoreDetailRow[]): Map<string, number> {
  const byGame = new Map<string, ScoreDetailRow[]>();
  for (const row of rows) {
    const list = byGame.get(row.gameId) ?? [];
    list.push(row);
    byGame.set(row.gameId, list);
  }

  const wins = new Map<string, number>();
  for (const gameRows of byGame.values()) {
    const maxTotal = Math.max(...gameRows.map((r) => r.total));
    for (const row of gameRows) {
      if (row.total === maxTotal) {
        wins.set(row.playerId, (wins.get(row.playerId) ?? 0) + 1);
      }
    }
  }
  return wins;
}

export function computePlayerStats(rows: ScoreDetailRow[]): PlayerStat[] {
  const winCounts = computeWinCounts(rows);
  const byPlayer = new Map<string, ScoreDetailRow[]>();
  for (const row of rows) {
    const list = byPlayer.get(row.playerId) ?? [];
    list.push(row);
    byPlayer.set(row.playerId, list);
  }

  return Array.from(byPlayer.entries())
    .map(([playerId, playerRows]) => {
      const totals = playerRows.map((r) => r.total);
      return {
        playerId,
        playerName: playerRows[0].playerName,
        gamesPlayed: playerRows.length,
        wins: winCounts.get(playerId) ?? 0,
        avgTotal: totals.reduce((a, b) => a + b, 0) / totals.length,
        highTotal: Math.max(...totals),
      };
    })
    .sort((a, b) => b.wins - a.wins || b.avgTotal - a.avgTotal);
}

export type StatsPeriod =
  | { granularity: "all" }
  | { granularity: "year"; year: number }
  | { granularity: "month"; year: number; month: number };

export function rowsInPeriod(rows: ScoreDetailRow[], period: StatsPeriod): ScoreDetailRow[] {
  if (period.granularity === "all") return rows;
  if (period.granularity === "year") return rows.filter((r) => r.playedYear === period.year);
  return rows.filter((r) => r.playedYear === period.year && r.playedMonth === period.month);
}

/** A field left blank means 0 points, like the "-" on the paper sheet. Without
 * this, zeros would be missing from the lowest scores and the averages.
 * Categories of an expansion that was not played stay empty. */
export function fillBlankScores(rows: ScoreDetailRow[]): ScoreDetailRow[] {
  return rows.map((row) => ({
    ...row,
    values: {
      ...row.values,
      ...Object.fromEntries(
        visibleCategories(row.expansions).map((c) => [c.key, row.values[c.key] ?? 0]),
      ),
    },
  }));
}

export interface ScoreRecord {
  value: number;
  /** The most recent time this score was reached. */
  playerName: string;
  playedOn: string;
  gameId: string;
  /** How often this exact score was reached in the period. */
  times: number;
}

export interface CategorySummary {
  key: ScoreCategoryKey | "total";
  high: ScoreRecord;
  low: ScoreRecord;
  average: number;
  /** Only players with a score in this category and period. */
  averageByPlayer: Record<string, number>;
}

/** Highest, lowest and average per category within a period, the total first.
 * Categories nobody scored in that period are left out. */
export function computeCategorySummaries(
  rows: ScoreDetailRow[],
  categories: ScoreCategoryKey[],
  period: StatsPeriod,
): CategorySummary[] {
  const newestFirst = [...rowsInPeriod(rows, period)].sort((a, b) =>
    b.playedOn.localeCompare(a.playedOn),
  );
  const average = (values: number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;

  return (["total", ...categories] as const).flatMap((key) => {
    const scores = newestFirst.flatMap((row) => {
      const value = key === "total" ? row.total : row.values[key];
      return value === undefined ? [] : [{ row, value }];
    });
    if (scores.length === 0) return [];

    function record(value: number): ScoreRecord {
      const matches = scores.filter((s) => s.value === value);
      const { playerName, playedOn, gameId } = matches[0].row;
      return { value, playerName, playedOn, gameId, times: matches.length };
    }

    const byPlayer = new Map<string, number[]>();
    for (const { row, value } of scores) {
      byPlayer.set(row.playerId, [...(byPlayer.get(row.playerId) ?? []), value]);
    }

    return [
      {
        key,
        high: record(Math.max(...scores.map((s) => s.value))),
        low: record(Math.min(...scores.map((s) => s.value))),
        average: average(scores.map((s) => s.value)),
        averageByPlayer: Object.fromEntries(
          [...byPlayer].map(([id, values]) => [id, average(values)]),
        ),
      },
    ];
  });
}

export function listAvailablePeriods(
  rows: ScoreDetailRow[],
): { years: number[]; monthsByYear: Record<number, number[]> } {
  const monthsByYear: Record<number, Set<number>> = {};
  for (const row of rows) {
    const months = monthsByYear[row.playedYear] ?? new Set<number>();
    months.add(row.playedMonth);
    monthsByYear[row.playedYear] = months;
  }

  const years = Object.keys(monthsByYear)
    .map(Number)
    .sort((a, b) => b - a);

  const result: Record<number, number[]> = {};
  for (const year of years) {
    result[year] = Array.from(monthsByYear[year]).sort((a, b) => b - a);
  }

  return { years, monthsByYear: result };
}

export function computeBestPeriods(
  rows: ScoreDetailRow[],
  granularity: "month" | "year",
): { bestByHighest: PeriodBest | null; bestByAverage: PeriodBest | null } {
  const groups = new Map<string, ScoreDetailRow[]>();
  for (const row of rows) {
    const key =
      granularity === "year" ? `${row.playedYear}` : `${row.playedYear}-${row.playedMonth}`;
    const list = groups.get(key) ?? [];
    list.push(row);
    groups.set(key, list);
  }

  let bestByHighest: PeriodBest | null = null;
  let bestByAverage: PeriodBest | null = null;

  for (const [key, groupRows] of groups.entries()) {
    const [yearStr, monthStr] = key.split("-");
    const year = Number(yearStr);
    const month = monthStr ? Number(monthStr) : undefined;

    const highRow = groupRows.reduce((best, r) => (r.total > best.total ? r : best));
    if (!bestByHighest || highRow.total > bestByHighest.value) {
      bestByHighest = { year, month, value: highRow.total, playerName: highRow.playerName };
    }

    const avg = groupRows.reduce((sum, r) => sum + r.total, 0) / groupRows.length;
    if (!bestByAverage || avg > bestByAverage.value) {
      bestByAverage = { year, month, value: avg };
    }
  }

  return { bestByHighest, bestByAverage };
}

export interface CategoryTrendPoint {
  year: number;
  month?: number;
  values: Partial<Record<ScoreCategoryKey, number>>;
}

export function computeCategoryTrend(
  rows: ScoreDetailRow[],
  categories: ScoreCategoryKey[],
  granularity: "year" | "month",
): CategoryTrendPoint[] {
  const groups = new Map<string, ScoreDetailRow[]>();
  for (const row of rows) {
    const key =
      granularity === "year" ? `${row.playedYear}` : `${row.playedYear}-${row.playedMonth}`;
    const list = groups.get(key) ?? [];
    list.push(row);
    groups.set(key, list);
  }

  const points: CategoryTrendPoint[] = [];
  for (const [key, groupRows] of groups.entries()) {
    const [yearStr, monthStr] = key.split("-");
    const year = Number(yearStr);
    const month = monthStr ? Number(monthStr) : undefined;

    const values: Partial<Record<ScoreCategoryKey, number>> = {};
    for (const catKey of categories) {
      const withValue = groupRows.filter((r) => r.values[catKey] !== undefined);
      if (withValue.length > 0) {
        values[catKey] =
          withValue.reduce((sum, r) => sum + (r.values[catKey] ?? 0), 0) / withValue.length;
      }
    }

    points.push({ year, month, values });
  }

  points.sort((a, b) => (a.year !== b.year ? a.year - b.year : (a.month ?? 0) - (b.month ?? 0)));
  return points;
}

/** Everyone who played, most games first. */
export function listPlayersByGames(
  rows: ScoreDetailRow[],
): { id: string; name: string; games: number }[] {
  const players = new Map<string, { id: string; name: string; games: number }>();
  for (const row of rows) {
    const player = players.get(row.playerId) ?? { id: row.playerId, name: row.playerName, games: 0 };
    player.games += 1;
    players.set(row.playerId, player);
  }
  return [...players.values()].sort((a, b) => b.games - a.games || a.name.localeCompare(b.name));
}

export interface HeadToHeadStats {
  games: number;
  ties: number;
  a: { wins: number; averageTotal: number };
  b: { wins: number; averageTotal: number };
  categories: { key: ScoreCategoryKey; averageA: number; averageB: number }[];
}

/** Compares two players over the games both took part in. A win means scoring
 * more than the other one, whatever any third player did. */
export function computeHeadToHead(
  rows: ScoreDetailRow[],
  playerA: string,
  playerB: string,
  categories: ScoreCategoryKey[],
): HeadToHeadStats {
  const rowsOfB = new Map(rows.filter((r) => r.playerId === playerB).map((r) => [r.gameId, r]));
  const pairs = rows
    .filter((r) => r.playerId === playerA)
    .flatMap((a) => {
      const b = rowsOfB.get(a.gameId);
      return b ? [{ a, b }] : [];
    });

  const average = (values: number[]) =>
    values.length === 0 ? 0 : values.reduce((sum, v) => sum + v, 0) / values.length;

  return {
    games: pairs.length,
    ties: pairs.filter(({ a, b }) => a.total === b.total).length,
    a: {
      wins: pairs.filter(({ a, b }) => a.total > b.total).length,
      averageTotal: average(pairs.map(({ a }) => a.total)),
    },
    b: {
      wins: pairs.filter(({ a, b }) => b.total > a.total).length,
      averageTotal: average(pairs.map(({ b }) => b.total)),
    },
    // Only categories either of them scored in these games.
    categories: categories.flatMap((key) => {
      const scored = pairs.filter(
        ({ a, b }) => a.values[key] !== undefined || b.values[key] !== undefined,
      );
      if (scored.length === 0) return [];
      return [
        {
          key,
          averageA: average(scored.map(({ a }) => a.values[key] ?? 0)),
          averageB: average(scored.map(({ b }) => b.values[key] ?? 0)),
        },
      ];
    }),
  };
}
