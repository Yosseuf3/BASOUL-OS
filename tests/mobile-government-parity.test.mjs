import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { deadlineAlerts, filterTransactions } from "../features/government-transactions/government-transactions-core.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (path) => readFileSync(resolve(root, path), "utf8");
// Synthetic rows only — no real tenant data.
const base = { organization_id: "org-1", authority: "balady", type: "building_license", owner_name: "عميل تجريبي", notes: null, assignee_id: null, deadline_at: null };
const rows = [
  { ...base, id: "1", request_number: "10000000001", status: "returned", assignee_id: "user-1", deadline_at: "2027-01-01T00:00:00Z" },
  { ...base, id: "2", request_number: "10000000002", status: "completed", deadline_at: "2027-01-01T00:00:00Z" },
  { ...base, id: "3", request_number: "10000000003", status: "in_office", deadline_at: "2027-01-03T00:00:00Z" },
];

test("mobile gov parity: shared core filters search/status/mine like web", () => {
  assert.equal(filterTransactions(rows, { query: "0002" }).length, 1);
  assert.equal(filterTransactions(rows, { status: "returned" })[0].id, "1");
  assert.equal(filterTransactions(rows, { mineOnly: true, currentUserId: "user-1" })[0].id, "1");
});

test("mobile gov parity: deadline alerts exclude terminal, overdue first", () => {
  const alerts = deadlineAlerts(rows, new Date("2027-01-02T00:00:00Z"));
  assert.deepEqual(alerts.map((a) => a.transaction.id), ["1", "3"]);
});

test("mobile gov screen wires search, chips, alerts and expandable detail", () => {
  const src = read("mobile/src/features/government-transactions/GovernmentTransactionsScreen.tsx");
  for (const marker of ["filterTransactions", "deadlineAlerts", "deadlineLabel", "معاملاتي", "مهل تحتاج انتباهك", "آخر حركة", "accessibilityState={{ expanded }}"]) {
    assert.ok(src.includes(marker), marker);
  }
});
