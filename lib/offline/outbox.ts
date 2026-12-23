import { getDb, OUTBOX_STORE, type OutboxEntry } from "@/lib/offline/db";
import { createClient } from "@/lib/supabase/client";
import { createGameRpc } from "@/lib/supabase/createGame";
import { newClientId } from "@/lib/utils/ids";
import { toCreateParams, type GameInput } from "@/lib/validation/gameInput";

/** Dispatched whenever the outbox contents change, so UI (OfflineSyncManager)
 * can refresh without polling. */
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
    input: { ...input, clientId: input.clientId ?? newClientId() },
    queuedAt: new Date().toISOString(),
  });
  notifyOutboxChanged();
}

export async function getPendingEntries(): Promise<OutboxEntry[]> {
  const db = await getDb();
  return db.getAll(OUTBOX_STORE);
}

export async function removeFromOutbox(id: number): Promise<void> {
  const db = await getDb();
  await db.delete(OUTBOX_STORE, id);
  notifyOutboxChanged();
}

export interface FlushResult {
  synced: number;
  failed: number;
}

let inFlight: Promise<FlushResult> | null = null;

/** Sends every queued game. Several triggers can fire at once (timer, "online",
 * tab becoming visible), so callers share the run that is already going. */
export function flushOutbox(): Promise<FlushResult> {
  inFlight ??= sendQueuedGames().finally(() => {
    inFlight = null;
  });
  return inFlight;
}

async function sendQueuedGames(): Promise<FlushResult> {
  const db = await getDb();
  const entries = await db.getAll(OUTBOX_STORE);
  if (entries.length === 0) {
    return { synced: 0, failed: 0 };
  }

  const supabase = createClient();
  let synced = 0;
  let failed = 0;

  for (const entry of entries) {
    if (entry.id === undefined) continue;

    // Games queued by an earlier version have no id yet. Store it before
    // sending, so a retry reuses the same one.
    if (!entry.input.clientId) {
      entry.input = { ...entry.input, clientId: newClientId() };
      await db.put(OUTBOX_STORE, entry);
    }

    const { error } = await createGameRpc(supabase, toCreateParams(entry.input));

    if (!error) {
      synced += 1;
      await db.delete(OUTBOX_STORE, entry.id);
      continue;
    }

    failed += 1;
    // Without a code the request never reached the database: just try later.
    // Skip entries the user deleted while this run was going.
    if (error.code && (await db.get(OUTBOX_STORE, entry.id))) {
      await db.put(OUTBOX_STORE, {
        ...entry,
        lastError: error.message,
        lastErrorCode: error.code,
      });
    }
  }

  notifyOutboxChanged();
  return { synced, failed };
}
