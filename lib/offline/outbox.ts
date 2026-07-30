import { getDb, OUTBOX_STORE } from "@/lib/offline/db";
import { createClient } from "@/lib/supabase/client";
import { toRpcParams, type GameInput } from "@/lib/validation/gameInput";

/** Dispatched whenever the outbox contents change, so UI (OfflineSyncManager)
 * can refresh its pending count without polling. */
export const OUTBOX_CHANGED_EVENT = "wingspan:outbox-changed";

function notifyOutboxChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(OUTBOX_CHANGED_EVENT));
  }
}

/** Queues a new game locally (IndexedDB) for later sync, used when the online
 * Server Action call fails due to no connectivity. */
export async function queueGame(input: GameInput): Promise<void> {
  const db = await getDb();
  await db.add(OUTBOX_STORE, {
    input,
    queuedAt: new Date().toISOString(),
  });
  notifyOutboxChanged();
}

export async function getPendingCount(): Promise<number> {
  const db = await getDb();
  return db.count(OUTBOX_STORE);
}

export interface FlushResult {
  synced: number;
  failed: number;
}

/** Replays every queued game against Supabase directly from the browser
 * (the same create_game_with_scores RPC the online Server Action uses,
 * just invoked client-side so it can run during a reconnect event without
 * needing our own server reachable). Entries that fail for a real reason
 * (not a network error, since this only runs while online) are left in
 * the outbox with their error message rather than dropped silently. */
export async function flushOutbox(): Promise<FlushResult> {
  const db = await getDb();
  const entries = await db.getAll(OUTBOX_STORE);
  if (entries.length === 0) {
    return { synced: 0, failed: 0 };
  }

  const supabase = createClient();
  let synced = 0;
  let failed = 0;

  for (const entry of entries) {
    const { error } = await supabase.rpc("create_game_with_scores", toRpcParams(entry.input));

    if (error) {
      failed += 1;
      await db.put(OUTBOX_STORE, { ...entry, lastError: error.message });
      continue;
    }

    synced += 1;
    if (entry.id !== undefined) {
      await db.delete(OUTBOX_STORE, entry.id);
    }
  }

  notifyOutboxChanged();
  return { synced, failed };
}
