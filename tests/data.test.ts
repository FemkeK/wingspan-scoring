import { describe, expect, it, vi } from "vitest";
import { scoresToCsv } from "@/lib/export/csv";
import { filterGames } from "@/lib/games/filter";
import { trimToGames } from "@/lib/offline/mirror";
import type { ScoreDetailsViewRow } from "@/lib/stats/queries";
import { fetchAllRows } from "@/lib/supabase/fetchAll";
import type { GameSummary } from "@/lib/types/domain";
import { newClientId } from "@/lib/utils/ids";
import { row } from "./helpers";

describe("fetchAllRows", () => {
  it("keeps reading past the 1000 row limit", async () => {
    const all = Array.from({ length: 2500 }, (_, i) => i);
    const page = vi.fn(async (from: number, to: number) => ({
      data: all.slice(from, to + 1),
      error: null,
    }));
    expect(await fetchAllRows(page)).toEqual(all);
    expect(page).toHaveBeenCalledTimes(3);
  });

  it("throws instead of returning part of the data", async () => {
    await expect(
      fetchAllRows(async () => ({ data: null, error: { message: "boom" } })),
    ).rejects.toThrow("boom");
  });
});

describe("CSV export", () => {
  it("quotes separators and defuses formulas", () => {
    const csv = scoresToCsv([row("g1", "a", 90, { playerName: "=1+1", startingPlayerId: "a" })], {
      g1: 'veel; "geluk"',
    });
    const [header, line] = csv.replace("\uFEFF", "").split("\r\n");
    expect(header.startsWith("date;game_id;")).toBe(true);
    expect(line).toContain("'=1+1;true;90;");
    expect(line.endsWith('"veel; ""geluk"""')).toBe(true);
  });
});

describe("offline copy", () => {
  const rows = ["g1", "g1", "g2", "g2", "g3"].map((game_id) => ({ game_id }) as ScoreDetailsViewRow);
  const ids = (result: ScoreDetailsViewRow[]) => result.map((r) => r.game_id);

  it("keeps whole games up to the limit", () => {
    expect(ids(trimToGames(rows, 2, 100))).toEqual(["g1", "g1", "g2", "g2"]);
  });

  it("drops the game that the row limit may have cut in half", () => {
    expect(ids(trimToGames(rows, 10, 5))).toEqual(["g1", "g1", "g2", "g2"]);
  });
});

describe("game filter", () => {
  const game = (id: string, playerId: string, asia: boolean): GameSummary => ({
    id,
    playedOn: "2026-01-01",
    expansions: { europe: true, oceania: false, asia, americas: false },
    playerCount: 1,
    topTotal: 1,
    players: [{ id: playerId, name: playerId }],
  });
  const games = [game("1", "a", true), game("2", "b", false)];

  it("combines player and expansion", () => {
    expect(filterGames(games, "", [])).toHaveLength(2);
    expect(filterGames(games, "a", ["asia"]).map((g) => g.id)).toEqual(["1"]);
    expect(filterGames(games, "b", ["asia"])).toEqual([]);
  });
});

describe("newClientId", () => {
  it("is a valid, unique v4 UUID", () => {
    const id = newClientId();
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(newClientId()).not.toBe(id);
  });
});
