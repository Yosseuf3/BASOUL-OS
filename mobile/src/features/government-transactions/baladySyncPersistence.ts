import { secureStorage, type KeyValueStore } from "../../config/secureStorage";
import type {
  BaladyAutoSyncSummary,
  BaladySyncUndoRecord,
} from "../../../../features/government-transactions/balady-sync-core.mjs";

// The auto-sync preference and the last sync's undo batch used to live only
// in component state, so closing the screen silently dropped both. They are
// now persisted per user + organization in secure storage (undo records hold
// before-snapshots of tenant rows, so they do not belong in AsyncStorage)
// and restored when the screen reopens. Undo expires after 30 days so a
// stale batch can never revert much newer work.

export const BALADY_UNDO_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export type BaladySyncPersistedState = {
  autoSync: boolean;
  lastBatch: BaladySyncUndoRecord[];
  syncSummary: BaladyAutoSyncSummary | null;
  savedAt: number;
};

export function baladySyncStorageKey(userId: string, organizationId: string): string {
  return `basoul.balady-sync.${userId}.${organizationId}`;
}

export function parseBaladySyncState(
  raw: string | null,
  now: number = Date.now(),
): BaladySyncPersistedState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<BaladySyncPersistedState>;
    if (typeof parsed.autoSync !== "boolean" || !Array.isArray(parsed.lastBatch)) return null;
    const savedAt = typeof parsed.savedAt === "number" ? parsed.savedAt : 0;
    const undoFresh = now - savedAt <= BALADY_UNDO_TTL_MS;
    return {
      autoSync: parsed.autoSync,
      lastBatch: undoFresh ? parsed.lastBatch : [],
      syncSummary: undoFresh ? (parsed.syncSummary ?? null) : null,
      savedAt,
    };
  } catch {
    return null;
  }
}

export async function loadBaladySyncState(
  userId: string,
  organizationId: string,
  storage: KeyValueStore = secureStorage,
): Promise<BaladySyncPersistedState | null> {
  try {
    return parseBaladySyncState(await storage.getItem(baladySyncStorageKey(userId, organizationId)));
  } catch {
    return null;
  }
}

export async function saveBaladySyncState(
  userId: string,
  organizationId: string,
  state: Omit<BaladySyncPersistedState, "savedAt">,
  storage: KeyValueStore = secureStorage,
): Promise<void> {
  try {
    await storage.setItem(
      baladySyncStorageKey(userId, organizationId),
      JSON.stringify({ ...state, savedAt: Date.now() } satisfies BaladySyncPersistedState),
    );
  } catch {
    // Persistence is best-effort: the in-memory state still works this visit.
  }
}
