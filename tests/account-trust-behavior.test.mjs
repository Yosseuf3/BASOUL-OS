import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import ts from "typescript";

// Edge-case behavioral tests for account export/deletion logic, beside the
// main-path coverage and regex guards in account-trust.test.mjs.

const root = fileURLToPath(new URL("../", import.meta.url));
// Objects created inside the vm realm fail deepStrictEqual prototype checks.
const plain = (value) => JSON.parse(JSON.stringify(value));

function load(relative, stubs = {}, cache = new Map()) {
  const filename = resolve(root, relative);
  if (cache.has(filename)) return cache.get(filename);
  const compiled = { exports: {} };
  cache.set(filename, compiled.exports);
  const require = (name) => {
    if (name in stubs) return stubs[name];
    if (name.startsWith("@/")) return load(`${name.slice(2)}.ts`, stubs, cache);
    return load(resolve(dirname(filename), `${name}.ts`).slice(root.length), stubs, cache);
  };
  const js = ts.transpileModule(readFileSync(filename, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  runInNewContext(js, { exports: compiled.exports, module: compiled, require, process, Headers });
  cache.set(filename, compiled.exports);
  return compiled.exports;
}

const trust = load("lib/account/trust.ts");
const membership = (overrides = {}) => ({
  organizationId: "org-1",
  organizationName: "Org",
  role: "member",
  status: "active",
  activeMemberCount: 2,
  activeOwnerCount: 1,
  ...overrides,
});

test("deletion eligibility ignores inactive memberships entirely", () => {
  const result = trust.evaluateDeletionEligibility([
    membership({ status: "suspended", role: "owner", activeMemberCount: 5, activeOwnerCount: 1 }),
    membership({ organizationId: "org-2", status: "invited", activeMemberCount: 1 }),
  ]);
  assert.equal(result.eligible, true);
  assert.deepEqual(plain(result.blockingOrganizations), []);
  assert.deepEqual(plain(result.soleMemberOrganizations), []);
  assert.deepEqual(plain(result.retainedOrganizations), []);
});

test("deletion eligibility fails safe on inconsistent owner counts", () => {
  // A shared organization whose owner count reads as zero must still block:
  // orphaning a shared organization is the unsafe direction.
  const result = trust.evaluateDeletionEligibility([
    membership({ role: "owner", activeMemberCount: 3, activeOwnerCount: 0 }),
  ]);
  assert.equal(result.eligible, false);
  assert.equal(result.blockingOrganizations.length, 1);
  assert.deepEqual(plain(result.retainedOrganizations), []);

  const empty = trust.evaluateDeletionEligibility([]);
  assert.equal(empty.eligible, true);
  assert.deepEqual(plain(empty.soleMemberOrganizations), []);
});

test("export row filter requires an exact owner match", () => {
  const rows = [
    { id: "a", user_id: "user-a" },
    { id: "b", user_id: "User-A" },
    { id: "c", user_id: null },
    { id: "d" },
  ];
  assert.deepEqual(trust.filterOwnRows(rows, "user-a").map((row) => row.id), ["a"]);
  assert.deepEqual(plain(trust.filterOwnRows(rows, "")), []);
  assert.deepEqual(plain(trust.filterOwnRows([], "user-a")), []);
});

test("account export includes only known tables and strips membership internals", () => {
  const accountExport = trust.buildAccountExport({
    exportedAt: "2026-12-21T00:00:00.000Z",
    account: { id: "user-a", email: "a@example.test", fullName: "A" },
    memberships: [membership()],
    tables: {
      projects: [{ id: "p-1", user_id: "user-a" }],
      // Not an exportable table: must never leak into the export.
      organization_memberships: [{ id: "m-1", user_id: "user-a" }],
    },
  });
  assert.deepEqual(Object.keys(accountExport.data), ["projects"]);
  assert.deepEqual(plain(accountExport.unavailableTables), []);
  assert.deepEqual(plain(accountExport.memberships), [
    { organizationId: "org-1", organizationName: "Org", role: "member", status: "active" },
  ]);
  assert.equal(new Set(trust.EXPORT_TABLES).size, trust.EXPORT_TABLES.length);
});

test("export tables match the authorized workspace resources exactly", () => {
  const auth = load("lib/auth/authorized-workspace.ts", {
    "@supabase/supabase-js": { createClient: () => ({}) },
  });
  assert.deepEqual([...trust.EXPORT_TABLES], [...auth.AUTHORIZED_RESOURCES]);
});

test("CSV export handles empty exports, nulls, objects and newlines", () => {
  const empty = trust.buildAccountExport({
    exportedAt: "2026-12-21T00:00:00.000Z",
    account: { id: "user-a", email: "a@example.test", fullName: "A" },
    memberships: [],
    tables: {},
  });
  assert.equal(trust.exportToCsv(empty), "table\n");

  const accountExport = trust.buildAccountExport({
    exportedAt: "2026-12-21T00:00:00.000Z",
    account: { id: "user-a", email: "a@example.test", fullName: "A" },
    memberships: [],
    tables: {
      tasks: [
        { id: "t-1", user_id: "user-a", title: "line one\nline two", note: null, meta: { a: 1 } },
      ],
      projects: [{ id: "p-1", user_id: "user-a", name: "P", budget: 0 }],
    },
  });
  const csv = trust.exportToCsv(accountExport);
  const lines = csv.split("\n");
  // Columns are the union in EXPORT_TABLES order (projects before tasks),
  // even though tasks was supplied first.
  assert.equal(lines[0], "table,id,user_id,name,budget,title,note,meta");
  assert.equal(lines[1], "projects,p-1,user-a,P,0,,,");
  assert.ok(csv.includes('tasks,t-1,user-a,,,"line one\nline two",,"{""a"":1}"'));
  assert.ok(csv.endsWith("\n"));
});

test("deletion confirmation rejects near-miss emails", () => {
  assert.equal(trust.isDeletionConfirmationValid("a@example.test", "a+tag@example.test"), false);
  assert.equal(trust.isDeletionConfirmationValid("a@example.test", "a @example.test"), false);
  assert.equal(trust.isDeletionConfirmationValid("a@example.test", "a@example.test "), true);
  assert.equal(trust.isDeletionConfirmationValid("  ", "  "), false);
});

test("grace-period execution date crosses month and leap-year boundaries", () => {
  const requestedAt = new Date("2028-02-10T12:00:00.000Z");
  const executeAfter = trust.deletionExecuteAfter(requestedAt);
  assert.equal(executeAfter.toISOString(), "2028-03-11T12:00:00.000Z");
  // The input date must not be mutated.
  assert.equal(requestedAt.toISOString(), "2028-02-10T12:00:00.000Z");
});
