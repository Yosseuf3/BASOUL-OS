import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import {
  TRANSACTION_STATUSES,
  deadlineAlerts,
  deadlineLabel,
  deadlineState,
  describeTransactionChanges,
  filterTransactions,
  kanbanColumns,
  onlyOwnOrganization,
  parseTransactionCsv,
  validateTransactionInput,
} from "../features/government-transactions/government-transactions-core.mjs";

const NOW = new Date("2026-12-29T12:00:00+03:00");
const tx = (overrides = {}) => ({
  id: "tx-1",
  organization_id: "org-a",
  user_id: "user-1",
  project_id: null,
  assignee_id: "user-2",
  type: "building_license",
  authority: "balady",
  status: "in_office",
  request_number: "900000101",
  owner_name: "مالك تجريبي",
  received_date: "2026-12-20",
  status_changed_at: "2026-12-28T09:00:00+03:00",
  deadline_at: null,
  external_url: null,
  notes: null,
  created_at: "2026-12-20T09:00:00+03:00",
  updated_at: "2026-12-28T09:00:00+03:00",
  ...overrides,
});

test("tenant isolation: rows from another organization are never shown", () => {
  const rows = [tx(), tx({ id: "tx-2", organization_id: "org-b" }), tx({ id: "tx-3", organization_id: undefined })];
  assert.deepEqual(onlyOwnOrganization(rows, "org-a").map((r) => r.id), ["tx-1"]);
  assert.deepEqual(onlyOwnOrganization(rows, null), []);
  assert.deepEqual(onlyOwnOrganization(rows, ""), []);
});

test("kanban columns follow the Balady pipeline order including returned", () => {
  const rows = TRANSACTION_STATUSES.map((status, i) => tx({ id: `tx-${i}`, status }));
  const { columns, unplaced } = kanbanColumns(rows);
  assert.deepEqual(columns.map((c) => c.status), [
    "draft", "sent_to_office", "in_office", "at_municipality",
    "approved_awaiting_payment", "completed", "returned",
    "rejected", "cancelled",
  ]);
  assert.deepEqual(columns.map((c) => c.label), [
    "مسودة", "مرسلة للمكتب", "داخل المكتب", "عند الأمانة",
    "معتمدة بانتظار السداد/الإصدار", "منجزة", "معادة",
    "مرفوضة", "ملغاة",
  ]);
  assert.equal(unplaced, 0);
  assert.equal(kanbanColumns([tx({ status: "mystery" })]).unplaced, 1);
});

test("filters combine type, authority, engineer, mine-only and search", () => {
  const rows = [
    tx(),
    tx({ id: "tx-2", type: "survey_decision", authority: "municipality", assignee_id: "user-9", request_number: "111" }),
    tx({ id: "tx-3", assignee_id: null, request_number: "222" }),
  ];
  assert.deepEqual(filterTransactions(rows, { type: "survey_decision" }).map((r) => r.id), ["tx-2"]);
  assert.deepEqual(filterTransactions(rows, { authority: "municipality" }).map((r) => r.id), ["tx-2"]);
  assert.deepEqual(filterTransactions(rows, { assigneeId: "unassigned" }).map((r) => r.id), ["tx-3"]);
  assert.deepEqual(
    filterTransactions(rows, { mineOnly: true, currentUserId: "user-2" }).map((r) => r.id),
    ["tx-1"],
  );
  assert.deepEqual(filterTransactions(rows, { query: "9000001" }).map((r) => r.id), ["tx-1"]);
  assert.deepEqual(filterTransactions(rows, { query: "مالك" }).length, 3);
});

test("deadline states: overdue, due within 48h, ok, none, completed never alerts", () => {
  assert.equal(deadlineState(tx({ deadline_at: "2026-12-29T10:00:00+03:00" }), NOW).kind, "overdue");
  assert.equal(deadlineState(tx({ deadline_at: "2026-12-31T10:00:00+03:00" }), NOW).kind, "due_soon");
  assert.equal(deadlineState(tx({ deadline_at: "2027-01-10T10:00:00+03:00" }), NOW).kind, "ok");
  assert.equal(deadlineState(tx(), NOW).kind, "none");
  assert.equal(
    deadlineState(tx({ status: "completed", deadline_at: "2026-12-01T10:00:00+03:00" }), NOW).kind,
    "done",
  );
  assert.match(deadlineLabel(deadlineState(tx({ deadline_at: "2026-12-28T12:00:00+03:00" }), NOW)), /متأخرة/);
  const alerts = deadlineAlerts([
    tx({ id: "soon", deadline_at: "2026-12-30T12:00:00+03:00" }),
    tx({ id: "late", deadline_at: "2026-12-28T12:00:00+03:00" }),
    tx({ id: "done", status: "completed", deadline_at: "2026-12-01T12:00:00+03:00" }),
    tx({ id: "far", deadline_at: "2027-02-01T12:00:00+03:00" }),
  ], NOW);
  assert.deepEqual(alerts.map((a) => a.transaction.id), ["late", "soon"]);
});

test("validation rejects unknown enums, bad URLs and non-member assignees", () => {
  const base = {
    type: "building_license", authority: "balady", status: "in_office",
    request_number: "123", owner_name: null, project_id: null,
    assignee_id: "user-2", received_date: null, deadline_at: null,
    external_url: "https://balady.gov.sa/example", notes: null,
  };
  assert.deepEqual(validateTransactionInput(base, { memberIds: ["user-2"], projectIds: [] }), []);
  assert.ok(validateTransactionInput({ ...base, type: "castle" }).length > 0);
  assert.ok(validateTransactionInput({ ...base, request_number: "  " }).length > 0);
  assert.ok(validateTransactionInput({ ...base, external_url: "javascript:alert(1)" }).length > 0);
  assert.ok(validateTransactionInput(base, { memberIds: ["someone-else"] }).length > 0);
  assert.ok(validateTransactionInput({ ...base, project_id: "p-x" }, { projectIds: ["p-a"] }).length > 0);
});

test("what-changed describes status, assignee and deadline moves in Arabic", () => {
  const before = tx();
  const after = tx({ status: "returned", assignee_id: "user-9", deadline_at: "2027-01-02T09:00:00+03:00" });
  const changes = describeTransactionChanges(before, after, (id) => id ?? "غير مسندة");
  assert.ok(changes.some((c) => c.includes("داخل المكتب") && c.includes("معادة")));
  assert.ok(changes.some((c) => c.includes("المسؤول")));
  assert.ok(changes.some((c) => c.includes("المهلة")));
  assert.deepEqual(describeTransactionChanges(null, after), ["أُنشئت المعاملة"]);
  assert.deepEqual(describeTransactionChanges(before, tx()), []);
});

test("CSV import parses Arabic headers/labels, quoted cells and date deadlines", () => {
  const csv = [
    "النوع,رقم الطلب,الجهة,المالك,الحالة,المهلة,رابط بلدي",
    'رخصة بناء,900000101,بلدي,"مالك, تجريبي",داخل المكتب,2027-01-05,https://example.invalid/tx',
    "قرار مساحي,6118028,الأمانة,,معادة,,",
  ].join("\n");
  const { rows, errors } = parseTransactionCsv(csv);
  assert.deepEqual(errors, []);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].type, "building_license");
  assert.equal(rows[0].owner_name, "مالك, تجريبي");
  assert.equal(rows[0].deadline_at, "2027-01-05T23:59:00+03:00");
  assert.equal(rows[1].status, "returned");
  assert.equal(rows[1].authority, "municipality");
});

test("CSV import reports every bad row with its line and imports nothing silently", () => {
  const csv = [
    "type,request_number,authority,status,external_url",
    "building_license,100,balady,in_office,",
    "castle,101,balady,in_office,",
    "building_license,,balady,in_office,",
    "building_license,100,balady,in_office,",
    "building_license,102,balady,sideways,notaurl",
    "building_license,103,balady,in_office,",
  ].join("\n");
  const { rows, errors } = parseTransactionCsv(csv, { existingKeys: new Set(["balady:103"]) });
  assert.deepEqual(rows.map((r) => r.request_number), ["100"]);
  const lines = errors.map((e) => e.line);
  assert.ok(lines.includes(3), "unknown type line");
  assert.ok(lines.includes(4), "missing number line");
  assert.ok(lines.includes(5), "duplicate inside file line");
  assert.ok(lines.includes(6), "bad status/url line");
  assert.ok(lines.includes(7), "already existing line");
  assert.deepEqual(parseTransactionCsv("").errors.length, 1);
  assert.match(parseTransactionCsv("foo,bar\n1,2").errors[0].message, /رقم الطلب/);
});

test("migration keeps deny-by-default own-organization RLS and no anon grants", async () => {
  const sql = await readFile(
    new URL("../supabase/migrations/20261229120000_government_transactions.sql", import.meta.url),
    "utf8",
  );
  for (const table of [
    "government_transactions",
    "government_transaction_events",
    "government_transaction_attachments",
  ]) {
    assert.match(sql, new RegExp(`alter table public\\.${table} enable row level security`));
    assert.match(sql, new RegExp(`alter table public\\.${table} force row level security`));
    assert.match(sql, new RegExp(`revoke all on public\\.${table} from anon, public`));
    assert.doesNotMatch(sql, new RegExp(`grant[^;]*on public\\.${table}[^;]*to anon`));
  }
  // Every policy is gated on organization permission, never on a bare uid.
  const policies = sql.match(/create policy [^;]+;/g) ?? [];
  assert.ok(policies.length >= 10);
  for (const policy of policies) {
    assert.match(policy, /private\.has_permission\(organization_id, '(read|create|update|delete)'\)/);
  }
  // Events are append-only: select+insert grant, no update/delete policy.
  assert.match(sql, /grant select, insert on public\.government_transaction_events to authenticated/);
  assert.doesNotMatch(sql, /government_transaction_events_org_(update|delete)/);
  // Assignee must be an active member of the same organization (both tables).
  assert.match(sql, /membership\.status = 'active'/);
  assert.match(sql, /create trigger tasks_assert_active_assignee/);
  assert.match(sql, /create trigger government_transactions_assert_assignee/);
  assert.match(sql, /alter table public\.tasks\s+add column if not exists assignee_id/);
  // Identity cannot move between tenants.
  assert.match(sql, /organization_id, user_id and created_at are immutable/);
  // No Balady credentials / scraping surface in the migration.
  assert.doesNotMatch(sql, /password|service_role|http_get|net\.http/i);
  // Production-apply regression (2026-12-29): the schema has no profiles
  // table and no migration ledger, so executable SQL must reference
  // neither (comments documenting the failure are stripped first), every
  // assignee FK targets auth.users, a preflight names missing baseline
  // prerequisites before any DDL, and a pre-existing wrong-target FK is
  // repaired instead of kept by ADD COLUMN IF NOT EXISTS.
  const executableSql = sql.replace(/--[^\n]*/g, "");
  assert.doesNotMatch(executableSql, /public\.profiles|supabase_migrations/);
  assert.ok(
    (executableSql.match(/assignee_id uuid references auth\.users\(id\)/g) ?? [])
      .length >= 2,
    "tasks and government_transactions assignee FKs target auth.users",
  );
  assert.match(sql, /government_transactions migration prerequisites missing/);
  assert.match(sql, /govtx_ensure_fk\('public\.tasks', 'assignee_id', 'auth\.users'/);
  assert.match(
    sql,
    /govtx_ensure_fk\('public\.government_transactions', 'assignee_id', 'auth\.users'/,
  );
});

test("service scopes every query to the acting organization", async () => {
  const service = await readFile(
    new URL("../features/government-transactions/government-transaction-service.ts", import.meta.url),
    "utf8",
  );
  const queries = service.match(/\.from\("(government_transactions|government_transaction_events|government_transaction_attachments|tasks)"\)/g) ?? [];
  assert.ok(queries.length >= 8);
  // Each read/write chain pins organization_id (insert payload or eq filter).
  assert.ok((service.match(/organization_id/g) ?? []).length >= 12);
  assert.match(service, /onlyOwnOrganization/);
  assert.doesNotMatch(service, /service_role|SUPABASE_SERVICE/);
});
