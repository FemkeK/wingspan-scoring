import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  flushOutbox,
  getPendingEntries,
  queueGame,
  removeFromOutbox,
} from "@/lib/offline/outbox";
import { gameInputSchema, newGameSchema, type GameInput } from "@/lib/validation/gameInput";

const rpc = vi.fn();
vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({ rpc }) }));

const game: GameInput = {
  playedOn: "2026-12-23",
  expansions: { europe: true, oceania: false, asia: false, americas: false },
  notes: null,
  startingPlayerId: null,
  scores: [
    { playerId: "00000000-0000-4000-8000-000000000001", values: { birds: 40 } },
    { playerId: "00000000-0000-4000-8000-000000000002", values: { birds: 35 } },
  ],
};

beforeEach(async () => {
  rpc.mockReset().mockResolvedValue({ error: null });
  for (const entry of await getPendingEntries()) await removeFromOutbox(entry.id!);
});

describe("outbox", () => {
  it("accepts a game with an id", () => {
    expect(gameInputSchema.safeParse({ ...game, clientId: crypto.randomUUID() }).success).toBe(true);
  });

  it("sends a queued game once, with its id", async () => {
    await queueGame({ ...game, clientId: "11111111-1111-4111-8111-111111111111" });
    expect(await flushOutbox()).toEqual({ synced: 1, failed: 0 });
    expect(rpc).toHaveBeenCalledOnce();
    expect(rpc.mock.calls[0][1].p_client_id).toBe("11111111-1111-4111-8111-111111111111");
    expect(await getPendingEntries()).toEqual([]);
  });

  it("does not send twice when two triggers fire together", async () => {
    await queueGame(game);
    await Promise.all([flushOutbox(), flushOutbox()]);
    expect(rpc).toHaveBeenCalledOnce();
  });

  it("reuses the same id when the first attempt got no answer", async () => {
    await queueGame(game);
    rpc.mockResolvedValueOnce({ error: { code: "", message: "TypeError: Failed to fetch" } });
    await flushOutbox();
    const [waiting] = await getPendingEntries();
    expect(waiting.lastError).toBeUndefined();

    await flushOutbox();
    expect(rpc.mock.calls[1][1].p_client_id).toBe(rpc.mock.calls[0][1].p_client_id);
  });

  it("remembers why the database refused a game, and keeps it", async () => {
    await queueGame(game);
    rpc.mockResolvedValueOnce({ error: { code: "23503", message: "player is gone" } });
    await flushOutbox();
    const [entry] = await getPendingEntries();
    expect(entry).toMatchObject({ lastErrorCode: "23503", lastError: "player is gone" });
  });

  it("still saves before migration 0003 has been run", async () => {
    vi.spyOn(console, "warn").mockImplementationOnce(() => {});
    rpc.mockResolvedValueOnce({ error: { code: "PGRST202", message: "no such function" } });
    await queueGame(game);
    expect(await flushOutbox()).toEqual({ synced: 1, failed: 0 });
    expect(rpc.mock.calls[1][1]).not.toHaveProperty("p_client_id");
  });
});

describe("starting player", () => {
  it("is required for a new game but not when saving an older one", () => {
    const result = newGameSchema.safeParse(game);
    expect(result.error?.issues[0].message).toBe("startingPlayerRequired");
    expect(gameInputSchema.safeParse(game).success).toBe(true);
    const withStarter = { ...game, startingPlayerId: game.scores[0].playerId };
    expect(newGameSchema.safeParse(withStarter).success).toBe(true);
  });
});
