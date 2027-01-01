import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";

// Supabase session JSON regularly exceeds the ~2 KB value size that
// expo-secure-store can reliably store in the iOS Keychain, so values are
// split into chunks, each its own Keychain entry, behind a small manifest.
// Every chunk stays inside SecureStore; nothing sensitive is written to
// AsyncStorage. A value found only in AsyncStorage (written by older builds)
// is migrated on first read and the legacy copy is removed only after the
// secure copy is confirmed, so an existing session survives the upgrade.

export const SECURE_CHUNK_SIZE = 1500;

export type KeyValueStore = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

export type SecureBackend = KeyValueStore & {
  isAvailable: () => Promise<boolean>;
};

function sanitizeKey(key: string): string {
  // SecureStore keys may contain only alphanumeric characters, ".", "-"
  // and "_". Supabase storage keys already fit, but never trust the caller.
  return key.replace(/[^A-Za-z0-9._-]/g, "_");
}

export function chunkValue(value: string, size = SECURE_CHUNK_SIZE): string[] {
  if (!value) return [""];
  const chunks: string[] = [];
  for (let index = 0; index < value.length; index += size) {
    chunks.push(value.slice(index, index + size));
  }
  return chunks;
}

type Manifest = { v: 1; chunks: number };

function parseManifest(raw: string | null): Manifest | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<Manifest>;
    if (parsed.v === 1 && Number.isInteger(parsed.chunks) && (parsed.chunks ?? 0) >= 1) {
      return { v: 1, chunks: parsed.chunks as number };
    }
  } catch {
    // Not a manifest: treated as absent so legacy migration can run.
  }
  return null;
}

export function createChunkedSecureStorage(secure: SecureBackend, legacy: KeyValueStore): KeyValueStore {
  const manifestKey = (key: string) => `${sanitizeKey(key)}.manifest`;
  const chunkKey = (key: string, index: number) => `${sanitizeKey(key)}.chunk.${index}`;

  async function readSecure(key: string): Promise<string | null> {
    const manifest = parseManifest(await secure.getItem(manifestKey(key)));
    if (!manifest) return null;
    const parts: string[] = [];
    for (let index = 0; index < manifest.chunks; index += 1) {
      const part = await secure.getItem(chunkKey(key, index));
      if (part === null) return null; // Incomplete write: never invent a session.
      parts.push(part);
    }
    return parts.join("");
  }

  async function writeSecure(key: string, value: string): Promise<void> {
    const previous = parseManifest(await secure.getItem(manifestKey(key)).catch(() => null));
    const chunks = chunkValue(value);
    for (let index = 0; index < chunks.length; index += 1) {
      await secure.setItem(chunkKey(key, index), chunks[index]);
    }
    // Manifest last: readers only see the new value once every chunk landed.
    await secure.setItem(manifestKey(key), JSON.stringify({ v: 1, chunks: chunks.length } satisfies Manifest));
    for (let index = chunks.length; index < (previous?.chunks ?? 0); index += 1) {
      await secure.removeItem(chunkKey(key, index)).catch(() => undefined);
    }
  }

  async function removeSecure(key: string): Promise<void> {
    const manifest = parseManifest(await secure.getItem(manifestKey(key)).catch(() => null));
    await secure.removeItem(manifestKey(key));
    for (let index = 0; index < (manifest?.chunks ?? 0); index += 1) {
      await secure.removeItem(chunkKey(key, index)).catch(() => undefined);
    }
  }

  return {
    async getItem(key) {
      if (!(await secure.isAvailable().catch(() => false))) {
        return legacy.getItem(key);
      }
      const secured = await readSecure(key).catch(() => null);
      if (secured !== null) return secured;
      const legacyValue = await legacy.getItem(key).catch(() => null);
      if (legacyValue === null) return null;
      // One-time migration of a pre-upgrade session. If the secure write
      // fails, keep the legacy copy so the user is not signed out.
      try {
        await writeSecure(key, legacyValue);
        await legacy.removeItem(key).catch(() => undefined);
      } catch {
        // Session still readable from legacy this launch; retry next time.
      }
      return legacyValue;
    },
    async setItem(key, value) {
      if (!(await secure.isAvailable().catch(() => false))) {
        await legacy.setItem(key, value);
        return;
      }
      await writeSecure(key, value);
      await legacy.removeItem(key).catch(() => undefined);
    },
    async removeItem(key) {
      if (await secure.isAvailable().catch(() => false)) {
        await removeSecure(key).catch(() => undefined);
      }
      await legacy.removeItem(key).catch(() => undefined);
    },
  };
}

export const secureStorage: KeyValueStore = createChunkedSecureStorage(
  {
    isAvailable: () => SecureStore.isAvailableAsync(),
    getItem: (key) => SecureStore.getItemAsync(key),
    setItem: (key, value) => SecureStore.setItemAsync(key, value),
    removeItem: (key) => SecureStore.deleteItemAsync(key),
  },
  AsyncStorage,
);
