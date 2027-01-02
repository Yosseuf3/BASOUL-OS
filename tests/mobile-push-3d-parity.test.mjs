import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildExpoPushMessages,
  chunkPushMessages,
  isDeadlineReminderIdentifier,
  isExpoPushToken,
  planDeadlineReminders,
} from "../features/notifications/push-core.mjs";
import {
  ARCHITECTURE_WEB_URL,
  isAllowedArchitectureNavigation,
} from "../features/architecture/mobile-viewer-core.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (path) => readFileSync(resolve(root, path), "utf8");
// Synthetic rows only — no real tenant data.
const now = new Date("2027-01-02T00:00:00Z");
const rows = [
  { id: "1", request_number: "10000000001", status: "returned", deadline_at: "2027-01-05T00:00:00Z" },
  { id: "2", request_number: "10000000002", status: "completed", deadline_at: "2027-01-05T00:00:00Z" },
  { id: "3", request_number: "10000000003", status: "in_office", deadline_at: "2027-01-01T00:00:00Z" },
  { id: "4", request_number: "10000000004", status: "in_office", deadline_at: null },
  { id: "5", request_number: "10000000005", status: "cancelled", deadline_at: "2027-01-05T00:00:00Z" },
];

test("push: deadline reminders at 48h/24h/2h, terminal and overdue excluded", () => {
  const plan = planDeadlineReminders(rows, now);
  assert.deepEqual(plan.map((r) => r.identifier), [
    "basoul-deadline-1-48h",
    "basoul-deadline-1-24h",
    "basoul-deadline-1-2h",
  ]);
  assert.equal(plan[0].triggerAt, "2027-01-03T00:00:00.000Z");
  assert.equal(plan[0].data.screen, "governmentTransactions");
  assert.ok(plan.every((r) => isDeadlineReminderIdentifier(r.identifier)));
});

test("push: past offsets are dropped, never scheduled in the past", () => {
  const soon = [{ id: "9", request_number: "9", status: "in_office", deadline_at: "2027-01-02T12:00:00Z" }];
  const plan = planDeadlineReminders(soon, now);
  assert.deepEqual(plan.map((r) => r.offsetHours), [2]);
});

test("push: expo messages validate tokens, dedupe and chunk at 100", () => {
  assert.ok(isExpoPushToken("ExponentPushToken[abc]"));
  assert.ok(!isExpoPushToken("not-a-token"));
  const messages = buildExpoPushMessages(
    ["ExponentPushToken[a]", "ExponentPushToken[a]", "junk", "ExpoPushToken[b]"],
    { title: "مهلة", body: "تنبيه", data: { screen: "governmentTransactions" } },
  );
  assert.equal(messages.length, 2);
  assert.equal(messages[0].channelId, "deadlines");
  assert.equal(buildExpoPushMessages(["ExponentPushToken[a]"], { title: "", body: "x" }).length, 0);
  assert.deepEqual(chunkPushMessages(Array.from({ length: 250 }), 100).map((c) => c.length), [100, 100, 50]);
});

test("3d viewer: navigation locked to BASOUL OS and Supabase auth hosts", () => {
  assert.equal(ARCHITECTURE_WEB_URL, "https://os.basoul.net/architecture");
  assert.ok(isAllowedArchitectureNavigation("https://os.basoul.net/architecture"));
  assert.ok(isAllowedArchitectureNavigation("https://os.basoul.net/login"));
  assert.ok(isAllowedArchitectureNavigation("https://example.supabase.co/auth/v1/callback"));
  assert.ok(!isAllowedArchitectureNavigation("https://os.basoul.net.evil.example/architecture"));
  assert.ok(!isAllowedArchitectureNavigation("http://os.basoul.net/architecture"));
  assert.ok(!isAllowedArchitectureNavigation("https://example.com/"));
  assert.ok(!isAllowedArchitectureNavigation("javascript:alert(1)"));
  assert.ok(!isAllowedArchitectureNavigation(null));
});

test("push wiring: plugin, permission-on-tap, token, scheduling, tap route", () => {
  const appJson = JSON.parse(read("mobile/app.json"));
  assert.ok(appJson.expo.plugins.some((p) => p === "expo-notifications" || p[0] === "expo-notifications"));
  const pkg = JSON.parse(read("mobile/package.json"));
  assert.match(pkg.dependencies["expo-notifications"], /^~57\./);
  const service = read("mobile/src/services/pushNotifications.ts");
  for (const marker of [
    "requestPermissionsAsync",
    "getExpoPushTokenAsync",
    "scheduleNotificationAsync",
    "syncDeadlineReminders",
    "addNotificationResponseReceivedListener",
    "push_tokens",
  ]) assert.ok(service.includes(marker), marker);
  const gov = read("mobile/src/features/government-transactions/GovernmentTransactionsScreen.tsx");
  assert.ok(gov.includes("syncDeadlineReminders(rows)"));
  const app = read("mobile/App.tsx");
  assert.ok(app.includes("addNotificationTapListener"));
  const panel = read("mobile/src/features/notifications/PushSettingsPanel.tsx");
  assert.ok(panel.includes("حدّ معلن"));
});

test("push server: own tokens only, RLS, no service-role secret", () => {
  const route = read("app/api/push/send/route.ts");
  assert.ok(route.includes("authenticatedDatabase"));
  assert.ok(route.includes('.eq("user_id", auth.user.id)'));
  assert.ok(!route.includes("SERVICE_ROLE"));
  const sender = read("lib/push/expo-push-sender.ts");
  assert.match(sender, /fetchImpl\("https:\/\/exp\.host\/--\/api\/v2\/push\/send"/);
  assert.ok(!sender.includes("SERVICE_ROLE"));
  const migration = read("supabase/migrations/20270102130000_push_tokens.sql");
  for (const marker of [
    "enable row level security",
    "force row level security",
    "user_id = (select auth.uid())",
    "revoke all on public.push_tokens from anon, public",
    "NOT been done",
  ]) assert.ok(migration.includes(marker), marker);
});

test("3d wiring: full web service embedded, session token never injected", () => {
  const screen = read("mobile/src/features/architecture/Architecture3DWebViewScreen.tsx");
  assert.ok(screen.includes("ARCHITECTURE_WEB_URL"));
  assert.ok(screen.includes("isAllowedArchitectureNavigation"));
  assert.ok(!screen.includes("injectJavaScript"));
  assert.ok(!screen.includes("access_token"));
  const review = read("mobile/src/features/architecture/architecture-review-screen.tsx");
  assert.ok(review.includes("Architecture3DWebViewScreen"));
  assert.ok(review.includes("المشهد ثلاثي الأبعاد المحفوظ"));
});
