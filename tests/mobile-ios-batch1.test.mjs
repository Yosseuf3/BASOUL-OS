import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import ts from "typescript";

const root = fileURLToPath(new URL("../", import.meta.url));

// Execute the actual TypeScript modules with only native/external I/O mocked.
function load(relative, mocks = {}) {
  const filename = resolve(root, relative);
  const compiled = { exports: {} };
  const require = (name) => {
    if (name in mocks) return mocks[name];
    if (name.startsWith(".")) {
      const target = resolve(dirname(filename), name);
      for (const candidate of [`${target}.ts`, `${target}.tsx`]) {
        try { return load(candidate.slice(root.length), mocks); } catch { /* try next */ }
      }
    }
    return new Proxy({}, { get: (_, key) => String(key) });
  };
  const js = ts.transpileModule(readFileSync(filename, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  }).outputText;
  runInNewContext(js, { module: compiled, exports: compiled.exports, require, setTimeout, clearTimeout }, { filename });
  return compiled.exports;
}

function memoryStore() {
  const values = new Map();
  return {
    values,
    getItem: async (key) => values.get(key) ?? null,
    setItem: async (key, value) => { values.set(key, value); },
    removeItem: async (key) => { values.delete(key); },
  };
}

const secureModule = () => load("mobile/src/config/secureStorage.ts", {
  "@react-native-async-storage/async-storage": { default: memoryStore() },
  "expo-secure-store": {},
});

test("secure storage chunks a session larger than the Keychain value limit", async () => {
  const { createChunkedSecureStorage, SECURE_CHUNK_SIZE } = secureModule();
  const secure = { ...memoryStore(), isAvailable: async () => true };
  const legacy = memoryStore();
  const storage = createChunkedSecureStorage(secure, legacy);
  const session = JSON.stringify({ access_token: "a".repeat(4000), refresh_token: "r".repeat(500) });
  await storage.setItem("sb-test-auth-token", session);
  assert.equal(legacy.values.size, 0, "nothing sensitive lands in AsyncStorage");
  for (const value of secure.values.values()) assert.ok(value.length <= SECURE_CHUNK_SIZE + 64);
  assert.equal(await storage.getItem("sb-test-auth-token"), session);
  await storage.removeItem("sb-test-auth-token");
  assert.equal(await storage.getItem("sb-test-auth-token"), null);
  assert.equal(secure.values.size, 0, "manifest and chunks are all removed");
});

test("secure storage migrates a legacy AsyncStorage session without signing out", async () => {
  const { createChunkedSecureStorage } = secureModule();
  const secure = { ...memoryStore(), isAvailable: async () => true };
  const legacy = memoryStore();
  await legacy.setItem("sb-test-auth-token", "legacy-session");
  const storage = createChunkedSecureStorage(secure, legacy);
  assert.equal(await storage.getItem("sb-test-auth-token"), "legacy-session");
  assert.equal(legacy.values.has("sb-test-auth-token"), false, "legacy copy removed after migration");
  assert.equal(await storage.getItem("sb-test-auth-token"), "legacy-session", "now served from Keychain");

  // If the secure write fails, the legacy session must survive.
  const failing = { ...memoryStore(), isAvailable: async () => true, setItem: async () => { throw new Error("keychain"); } };
  const legacy2 = memoryStore();
  await legacy2.setItem("k", "keep-me");
  assert.equal(await createChunkedSecureStorage(failing, legacy2).getItem("k"), "keep-me");
  assert.equal(legacy2.values.get("k"), "keep-me");
});

test("secure storage falls back to legacy only when SecureStore is unavailable", async () => {
  const { createChunkedSecureStorage } = secureModule();
  const secure = { ...memoryStore(), isAvailable: async () => false };
  const legacy = memoryStore();
  const storage = createChunkedSecureStorage(secure, legacy);
  await storage.setItem("k", "v");
  assert.equal(await storage.getItem("k"), "v");
  assert.equal(secure.values.size, 0);
});

test("Saudi calendar day is Asia/Riyadh, not UTC", () => {
  const { riyadhDateKey, riyadhToday, SAUDI_TIME_ZONE } = load("mobile/src/dates/riyadh.ts");
  assert.equal(SAUDI_TIME_ZONE, "Asia/Riyadh");
  // 21:30 UTC is already 00:30 next day in Riyadh; UTC slicing said Jan 1.
  assert.equal(riyadhDateKey("2027-01-01T21:30:00.000Z"), "2027-01-02");
  assert.equal(riyadhDateKey("2027-01-01T20:59:00.000Z"), "2027-01-01");
  assert.equal(riyadhToday(new Date("2027-06-15T02:00:00.000Z")), "2027-06-15");
  for (const file of ["tasks/TasksScreen.tsx", "timeline/TimelineScreen.tsx", "notifications/NotificationsScreen.tsx"]) {
    const source = readFileSync(resolve(root, "mobile/src/features", file), "utf8");
    assert.doesNotMatch(source, /toISOString\(\)\.slice\(0, 10\)/, file);
    assert.match(source, /dates\/riyadh/, file);
  }
});

test("boot timeout bounds startup and expired sessions are classified", async () => {
  const { withBootTimeout, isSessionExpiredError } = load("mobile/src/features/auth/bootSession.ts");
  assert.equal(await withBootTimeout(Promise.resolve("ok"), 1000), "ok");
  await assert.rejects(withBootTimeout(new Promise(() => {}), 10), (error) => error?.name === "BootTimeoutError");
  assert.equal(isSessionExpiredError(new Error("Invalid Refresh Token: Refresh Token Not Found")), true);
  assert.equal(isSessionExpiredError(new Error("Network request failed")), false);
  const app = readFileSync(resolve(root, "mobile/App.tsx"), "utf8");
  assert.match(app, /bootError/);
  assert.match(app, /إعادة المحاولة/);
  assert.match(app, /withBootTimeout\(client\.auth\.getSession|withBootTimeout\(Promise\.all/);
  assert.match(app, /startAutoRefresh/);
  assert.match(app, /stopAutoRefresh/);
});

test("auth-link failures reach the login screen in Arabic, never raw", async () => {
  const { completeMobileAuthUrl } = load("mobile/src/features/auth/mobileAuth.ts", {
    "react-native": { Linking: { getInitialURL: async () => null } },
  });
  const client = { auth: { exchangeCodeForSession: async () => ({ error: { message: "otp_expired raw" } }) } };
  const expired = await completeMobileAuthUrl(client, "yosseufos://auth/callback?error_description=Email+link+is+invalid");
  assert.equal(expired.handled, true);
  assert.match(expired.error, /رابط تسجيل الدخول/);
  assert.doesNotMatch(expired.error, /invalid|otp/);
  const failed = await completeMobileAuthUrl(client, "yosseufos://auth/callback?code=abc");
  assert.match(failed.error, /رابط تسجيل الدخول/);
  const login = readFileSync(resolve(root, "mobile/src/features/auth/LoginScreen.tsx"), "utf8");
  assert.match(login, /initialError/);
  assert.match(readFileSync(resolve(root, "mobile/App.tsx"), "utf8"), /LoginScreen initialError=\{authLinkError\}/);
});

test("biometric lock is opt-in, relocks after the grace period only", () => {
  const { shouldRelock, BIOMETRIC_RELOCK_AFTER_MS } = load("mobile/src/features/auth/biometricLock.ts", {
    "@react-native-async-storage/async-storage": { default: memoryStore() },
    "expo-local-authentication": {},
  });
  const now = 1_000_000_000;
  assert.equal(shouldRelock(false, now - BIOMETRIC_RELOCK_AFTER_MS * 2, now), false, "never forced");
  assert.equal(shouldRelock(true, now - 60_000, now), false, "brief switch away stays open");
  assert.equal(shouldRelock(true, now - BIOMETRIC_RELOCK_AFTER_MS, now), true);
  assert.equal(shouldRelock(true, null, now), false);
  const account = readFileSync(resolve(root, "mobile/src/features/account/AccountScreen.tsx"), "utf8");
  assert.match(account, /قفل Face ID/);
  assert.doesNotMatch(account, /AsyncStorage|LocalAuthentication/, "account screen stays presentational");
  // The biometric switch lives in an explicit account-settings section,
  // before the sign-out control, with the session-persistence promise
  // stated in plain Arabic (owner request 2027-01-01).
  const sectionAt = account.indexOf("إعدادات الحساب — الدخول بالخواص الحيوية");
  const switchAt = account.indexOf("<Switch");
  const signOutAt = account.indexOf('accessibilityLabel={t("تسجيل الخروج", "Sign out")}');
  assert.ok(sectionAt >= 0, "explicit biometric account-settings section title");
  assert.ok(switchAt > sectionAt, "Face ID/fingerprint switch inside that section");
  assert.ok(signOutAt > switchAt, "biometric section precedes the sign-out button");
  assert.match(account, /accessibilityRole="switch"/);
  assert.match(account, /accessibilityLabel=\{t\("قفل التطبيق بـFace ID أو البصمة", "Lock the app with Face ID or fingerprint"\)\}/);
  assert.match(account, /checked: biometricLockEnabled/, "switch state mirrors the opt-in lock");
  assert.ok(account.includes("تبقى جلستك نشطة حتى تسجّل الخروج بنفسك"), "session stays active until manual sign-out");
  assert.match(account, /دون أن يُفرض عليك/, "lock stays optional, never forced");
});

test("auto-sync preference and undo batch persist per user and organization", async () => {
  const { baladySyncStorageKey, loadBaladySyncState, saveBaladySyncState, parseBaladySyncState, BALADY_UNDO_TTL_MS } =
    load("mobile/src/features/government-transactions/baladySyncPersistence.ts", {
      "@react-native-async-storage/async-storage": { default: memoryStore() },
      "expo-secure-store": {},
    });
  assert.notEqual(baladySyncStorageKey("u1", "o1"), baladySyncStorageKey("u1", "o2"));
  assert.notEqual(baladySyncStorageKey("u1", "o1"), baladySyncStorageKey("u2", "o1"));
  const storage = memoryStore();
  const batch = [{ id: "1", requestNumber: "4828", kind: "changed", transactionId: "t1", created: false, before: { status: "x" } }];
  await saveBaladySyncState("u1", "o1", { autoSync: false, lastBatch: batch, syncSummary: null }, storage);
  const restored = await loadBaladySyncState("u1", "o1", storage);
  assert.equal(restored.autoSync, false);
  assert.equal(JSON.stringify(restored.lastBatch), JSON.stringify(batch));
  assert.equal(await loadBaladySyncState("u1", "other-org", storage), null);
  const stale = parseBaladySyncState(JSON.stringify({ autoSync: true, lastBatch: batch, syncSummary: null, savedAt: 0 }), BALADY_UNDO_TTL_MS + 1);
  assert.equal(stale.autoSync, true, "preference survives");
  assert.equal(stale.lastBatch.length, 0, "stale undo expires");
  assert.equal(parseBaladySyncState("not-json"), null);
});

test("splash, Face ID permission, secure deps and build footer are configured", () => {
  const app = JSON.parse(readFileSync(resolve(root, "mobile/app.json"), "utf8")).expo;
  const plugins = Object.fromEntries(app.plugins.map((entry) => Array.isArray(entry) ? entry : [entry, {}]));
  assert.equal(plugins["expo-splash-screen"].backgroundColor, "#0B1020", "no white flash");
  assert.match(plugins["expo-splash-screen"].image, /BASOUL_OS_Lockup_Transparent\.png$/);
  assert.match(plugins["expo-local-authentication"].faceIDPermission, /Face ID/);
  assert.match(app.ios.infoPlist.NSFaceIDUsageDescription, /Face ID/);
  assert.ok("expo-secure-store" in plugins);
  const pkg = JSON.parse(readFileSync(resolve(root, "mobile/package.json"), "utf8"));
  for (const dep of ["expo-secure-store", "expo-local-authentication", "expo-splash-screen"]) {
    assert.match(pkg.dependencies[dep], /^~57\./, `${dep} matches Expo SDK 57`);
  }
  const supabase = readFileSync(resolve(root, "mobile/src/config/supabase.ts"), "utf8");
  assert.match(supabase, /storage: secureStorage/);
  assert.doesNotMatch(supabase, /from "@react-native-async-storage/);
  const appSource = readFileSync(resolve(root, "mobile/App.tsx"), "utf8");
  assert.match(appSource, /ios\.buildNumber/);
  assert.match(appSource, /android\.versionCode/);
  assert.match(appSource, /preventAutoHideAsync/);
});
