import { describe, expect, it } from "vitest";
import {
  computeBestPeriods,
  computeCategorySummaries,
  computeCategoryTrend,
  computeHeadToHead,
  computePlayerBreakdown,
  computePlayerStats,
  computeStartingPlayerAdvantage,
  computeWinCounts,
  fillBlankScores,
  listAvailablePeriods,
  listPlayersByGames,
} from "@/lib/stats/aggregate";
import { row } from "./helpers";

const rows = [
  row("g1", "a", 90, { playedOn: "2025-12-01", startingPlayerId: "a" }),
  row("g1", "b", 80, { playedOn: "2025-12-01", startingPlayerId: "a" }),
  // A tie.
  row("g2", "a", 100, { playedOn: "2026-01-05", startingPlayerId: "b" }),
  row("g2", "b", 100, { playedOn: "2026-01-05", startingPlayerId: "b" }),
  // No starting player recorded, and a third player who wins.
  row("g3", "a", 70, { playedOn: "2026-01-20" }),
  row("g3", "b", 75, { playedOn: "2026-01-20" }),
  row("g3", "c", 120, { playedOn: "2026-01-20" }),
];

describe("wins", () => {
  it("counts a tie as a win for everyone at the top", () => {
    expect(Object.fromEntries(computeWinCounts(rows))).toEqual({ a: 2, b: 1, c: 1 });
  });

  it("only looks at games with a recorded starting player", () => {
    expect(computeStartingPlayerAdvantage(rows)).toEqual({
      gamesWithStartingPlayer: 2,
      startingPlayerWins: 2,
      winRate: 1,
    });
  });

  it("orders players by wins and reports totals", () => {
    const [first] = computePlayerStats(rows);
    expect(first).toMatchObject({ playerId: "a", gamesPlayed: 3, wins: 2, highTotal: 100 });
    expect(first.avgTotal).toBeCloseTo(86.67, 2);
  });
});

describe("periods", () => {
  it("finds the best month by single score and by average", () => {
    const { bestByHighest, bestByAverage } = computeBestPeriods(rows, "month");
    expect(bestByHighest).toMatchObject({ year: 2026, month: 1, value: 120, playerName: "C" });
    expect(bestByAverage).toMatchObject({ year: 2026, month: 1, value: 93 });
  });

  it("lists periods newest first and the trend oldest first", () => {
    expect(listAvailablePeriods(rows)).toEqual({
      years: [2026, 2025],
      monthsByYear: { 2026: [1], 2025: [12] },
    });
    expect(computeCategoryTrend(rows, ["birds"], "year").map((p) => p.year)).toEqual([2025, 2026]);
  });

  it("skips categories a player never scored", () => {
    const [total, nectar] = computePlayerBreakdown(rows, "a", ["nectar"]);
    expect(total).toMatchObject({ high: 100, low: 70, sum: 260, sampleSize: 3 });
    expect(nectar.sampleSize).toBe(0);
  });
});

describe("head to head", () => {
  it("compares only the two players, ignoring a third", () => {
    const result = computeHeadToHead(rows, "a", "b", ["birds", "nectar"]);
    expect(result).toMatchObject({ games: 3, ties: 1, a: { wins: 1 }, b: { wins: 1 } });
    expect(result.categories.map((c) => c.key)).toEqual(["birds"]);
  });

  it("is empty for players who never met", () => {
    expect(computeHeadToHead(rows, "a", "nobody", ["birds"])).toMatchObject({
      games: 0,
      categories: [],
    });
  });

  it("preselects the players with the most games", () => {
    expect(listPlayersByGames(rows).map((p) => p.id)).toEqual(["a", "b", "c"]);
  });
});

describe("category summaries", () => {
  it("gives highest, lowest and average, with the total first", () => {
    const [total, birds] = computeCategorySummaries(rows, ["birds"], { granularity: "all" });
    expect(total).toMatchObject({ key: "total", high: { value: 120 }, low: { value: 70 } });
    expect(birds.average).toBeCloseTo(90.71, 2);
    expect(birds.averageByPlayer.b).toBe(85);
  });

  it("limits everything to the chosen period", () => {
    const [, birds] = computeCategorySummaries(rows, ["birds"], { granularity: "year", year: 2025 });
    expect(birds).toMatchObject({
      high: { value: 90, gameId: "g1", times: 1 },
      low: { value: 80, playerName: "B" },
      average: 85,
    });
    expect(computeCategorySummaries(rows, ["birds"], { granularity: "year", year: 2000 })).toEqual(
      [],
    );
  });

  it("reports the most recent of equal scores and how often it happened", () => {
    const [, birds] = computeCategorySummaries(rows, ["birds"], {
      granularity: "month",
      year: 2026,
      month: 1,
    });
    expect(birds.high.value).toBe(120);
    const tied = [row("old", "a", 5, { playedOn: "2026-01-01" }), row("new", "b", 5)];
    expect(computeCategorySummaries(tied, [], { granularity: "all" })[0].low).toMatchObject({
      gameId: "new",
      times: 2,
    });
  });
});

describe("blank fields", () => {
  it("counts them as 0, but only for categories that were in play", () => {
    const [filled] = fillBlankScores([row("g", "a", 10)]);
    expect(filled.values.eggs).toBe(0);
    expect(filled.values.birds).toBe(10);
    expect(filled.values.nectar).toBeUndefined();
  });
});
