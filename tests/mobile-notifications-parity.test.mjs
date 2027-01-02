import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url));
const read = (path) => readFileSync(resolve(root, path), "utf8");

test("mobile notifications parity: search, filters, mark-all, toggle, delete, locale body", () => {
  const screen = read("mobile/src/features/notifications/NotificationsScreen.tsx");
  for (const marker of ["onMarkAll", "onToggleRead", "onDelete", "localizedText", '"unread"', "Search notifications"]) {
    assert.ok(screen.includes(marker), marker);
  }
  const service = read("mobile/src/services/workspace.ts");
  for (const fn of ["markAllMobileNotificationsRead", "toggleMobileNotificationRead", "deleteMobileNotification"]) {
    assert.ok(service.includes(`export async function ${fn}`), fn);
  }
  // Every write stays scoped to the signed-in user + selected organization.
  const writes = service.slice(service.indexOf("markAllMobileNotificationsRead"), service.indexOf("createMobileTask"));
  assert.equal((writes.match(/eq\("organization_id", context\.organizationId\)\.eq\("user_id", context\.userId\)/g) ?? []).length, 3);
  const app = read("mobile/App.tsx");
  assert.ok(app.includes("onMarkAll={markAllNotifications}"));
  assert.ok(app.includes("locale={locale}"));
});
