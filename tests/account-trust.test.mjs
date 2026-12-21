import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

function loadTrust() {
  const source = read("lib/account/trust.ts");
  const js = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const compiled = { exports: {} };
  runInNewContext(js, { module: compiled, exports: compiled.exports });
  return compiled.exports;
}

const trust = loadTrust();

test("export contains only the account owner's rows, never another member's", () => {
  const accountExport = trust.buildAccountExport({
    exportedAt: "2026-12-21T00:00:00.000Z",
    account: { id: "user-a", email: "a@example.test", fullName: "A" },
    memberships: [
      {
        organizationId: "org-shared",
        organizationName: "Shared",
        role: "member",
        status: "active",
        activeMemberCount: 2,
        activeOwnerCount: 1,
      },
    ],
    tables: {
      projects: [
        { id: "p-a", user_id: "user-a", organization_id: "org-shared", name: "Mine" },
        { id: "p-b", user_id: "user-b", organization_id: "org-shared", name: "Theirs" },
        { id: "p-none", organization_id: "org-shared", name: "Ownerless" },
      ],
      tasks: [{ id: "t-b", user_id: "user-b", title: "Not mine" }],
    },
    unavailableTables: ["notifications"],
  });
  assert.deepEqual(accountExport.data.projects.map((row) => row.id), ["p-a"]);
  assert.deepEqual(accountExport.data.tasks, []);
  assert.deepEqual(accountExport.unavailableTables, ["notifications"]);
  const serialized = JSON.stringify(accountExport);
  assert.ok(!serialized.includes("user-b"));
  assert.ok(!serialized.includes("Theirs"));
});

test("CSV export is readable, names its source table and escapes cells", () => {
  const accountExport = trust.buildAccountExport({
    exportedAt: "2026-12-21T00:00:00.000Z",
    account: { id: "user-a", email: "a@example.test", fullName: "A" },
    memberships: [],
    tables: {
      tasks: [{ id: "t-1", user_id: "user-a", title: 'Say "hi", then go' }],
    },
  });
  const csv = trust.exportToCsv(accountExport);
  assert.match(csv, /^table,id,user_id,title\n/);
  assert.match(csv, /tasks,t-1,user-a,"Say ""hi"", then go"/);
});

test("deletion eligibility protects shared organizations and their members", () => {
  const soleOwnerShared = trust.evaluateDeletionEligibility([
    {
      organizationId: "org-1",
      organizationName: "Team",
      role: "owner",
      status: "active",
      activeMemberCount: 3,
      activeOwnerCount: 1,
    },
  ]);
  assert.equal(soleOwnerShared.eligible, false);
  assert.equal(soleOwnerShared.blockingOrganizations.length, 1);

  const mixed = trust.evaluateDeletionEligibility([
    {
      organizationId: "org-1",
      organizationName: "Team",
      role: "member",
      status: "active",
      activeMemberCount: 3,
      activeOwnerCount: 1,
    },
    {
      organizationId: "org-2",
      organizationName: "Solo",
      role: "owner",
      status: "active",
      activeMemberCount: 1,
      activeOwnerCount: 1,
    },
    {
      organizationId: "org-3",
      organizationName: "Co-owned",
      role: "owner",
      status: "active",
      activeMemberCount: 2,
      activeOwnerCount: 2,
    },
  ]);
  assert.equal(mixed.eligible, true);
  assert.deepEqual(mixed.soleMemberOrganizations.map((org) => org.organizationId), ["org-2"]);
  assert.deepEqual(
    mixed.retainedOrganizations.map((org) => org.organizationId).sort(),
    ["org-1", "org-3"],
  );
});

test("deletion requires typing the exact account email", () => {
  assert.equal(trust.isDeletionConfirmationValid("A@Example.test", " a@example.test "), true);
  assert.equal(trust.isDeletionConfirmationValid("a@example.test", "b@example.test"), false);
  assert.equal(trust.isDeletionConfirmationValid("a@example.test", ""), false);
  assert.equal(trust.isDeletionConfirmationValid("", ""), false);
});

test("grace period stays in sync across web, mobile and the migration", () => {
  assert.equal(trust.DELETION_GRACE_DAYS, 30);
  const migration = read("supabase/migrations/20261221120000_account_trust_deletion.sql");
  assert.match(migration, /interval '30 days'/);
  assert.doesNotMatch(migration, /interval '(?!30 days')\d+ days'/);
  const mobile = read("mobile/src/features/account/AccountScreen.tsx");
  assert.match(mobile, /DELETION_GRACE_DAYS = 30/);
  const executeAfter = trust.deletionExecuteAfter(new Date("2026-12-21T00:00:00.000Z"));
  assert.equal(executeAfter.toISOString(), "2027-01-20T00:00:00.000Z");
});

test("support channel is one published mailbox, mirrored on mobile", () => {
  const support = read("lib/config/support.ts");
  assert.match(support, /SUPPORT_EMAIL = "yosseuf\.radwan@gmail\.com"/);
  // No invented domain mailbox may be presented as the support channel.
  assert.doesNotMatch(support, /"support@basoul\.net"/);
  const mobile = read("mobile/src/features/account/AccountScreen.tsx");
  assert.match(mobile, /SUPPORT_EMAIL = "yosseuf\.radwan@gmail\.com"/);
  const welcome = read("app/welcome/page.tsx");
  assert.match(welcome, /supportMailto/);
  assert.match(welcome, /id="faq"/);
  assert.match(welcome, /BASOUL_Primary_Logo_Master\.png/);
});

test("web deletion UI is explicit, honest about the backend, and scoped", () => {
  const profile = read("app/settings/profile/page.tsx");
  assert.match(profile, /request_account_deletion/);
  assert.match(profile, /cancel_account_deletion/);
  assert.match(profile, /isDeletionConfirmationValid/);
  assert.match(profile, /DELETION_GRACE_DAYS/);
  assert.match(profile, /\.eq\("user_id", userId\)/);
  // Missing migration must fall back to the manual path, never fake success.
  assert.match(profile, /deletionBackendReady/);
  assert.match(profile, /ACCOUNT_DELETION_URL/);
  assert.doesNotMatch(profile, /service_role|SUPABASE_SERVICE/);
});

test("migration isolates deletion requests and the purge to the target user", () => {
  const migration = read("supabase/migrations/20261221120000_account_trust_deletion.sql");
  assert.match(migration, /force row level security/);
  assert.match(migration, /user_id = \(select auth\.uid\(\)\)/);
  assert.match(migration, /revoke all on public\.account_deletion_requests from public, anon, authenticated/);
  assert.match(migration, /delete from public\.%I where user_id = \$1/);
  assert.match(migration, /Transfer ownership of shared organizations/);
  assert.match(
    migration,
    /revoke all on function private\.execute_due_account_deletions\(\)\s+from public, anon, authenticated/,
  );
  assert.match(migration, /NOT applied to Production/);
  // The purge must never blanket-delete a shared table or organization.
  assert.doesNotMatch(migration, /delete from public\.organizations\s*;/);
  assert.doesNotMatch(migration, /truncate/i);
});
