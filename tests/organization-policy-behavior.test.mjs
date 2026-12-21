import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import ts from "typescript";

// Behavioral tests for the web organization/tenant logic. The TypeScript
// sources are transpiled and executed with stubbed imports, so these tests
// exercise the real functions instead of matching source text. They sit
// beside the regex guards in organization-foundation.test.mjs.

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

const rbac = load("lib/organizations/rbac.ts");
const policy = load("lib/organizations/policy.ts");
const context = load("lib/organizations/context.ts");

test("role permission matrix is exact and deny-by-default", () => {
  const all = [...rbac.ORGANIZATION_PERMISSIONS];
  assert.equal(all.length, 12);
  assert.deepEqual([...rbac.capabilitiesForRole("owner")].sort(), [...all].sort());
  assert.deepEqual(
    [...rbac.capabilitiesForRole("admin")].sort(),
    all.filter((permission) => permission !== "organization.update").sort(),
  );
  assert.deepEqual([...rbac.capabilitiesForRole("member")].sort(), [
    "business.create",
    "business.read",
    "business.update",
    "membership.read",
    "organization.read",
    "workspace.create",
    "workspace.read",
    "workspace.update",
  ]);
  assert.deepEqual([...rbac.capabilitiesForRole("viewer")].sort(), [
    "business.read",
    "membership.read",
    "organization.read",
    "workspace.read",
  ]);
  // No role below owner may delete business data except through owner/admin.
  assert.equal(rbac.hasOrganizationPermission("member", "business.delete"), false);
  assert.equal(rbac.hasOrganizationPermission("viewer", "workspace.create"), false);
  assert.equal(rbac.hasOrganizationPermission("admin", "organization.update"), false);
});

test("capabilitiesForRole returns a copy callers cannot use to escalate", () => {
  const caps = rbac.capabilitiesForRole("viewer");
  caps.add("business.delete");
  assert.equal(rbac.hasOrganizationPermission("viewer", "business.delete"), false);
  assert.equal(rbac.capabilitiesForRole("viewer").has("business.delete"), false);
});

test("member management and role assignment cannot escalate privilege", () => {
  assert.equal(rbac.canManageMember("owner", "owner"), true);
  assert.equal(rbac.canManageMember("owner", "viewer"), true);
  assert.equal(rbac.canManageMember("admin", "member"), true);
  assert.equal(rbac.canManageMember("admin", "viewer"), true);
  assert.equal(rbac.canManageMember("admin", "admin"), false);
  assert.equal(rbac.canManageMember("admin", "owner"), false);
  assert.equal(rbac.canManageMember("member", "viewer"), false);
  assert.equal(rbac.canManageMember("viewer", "viewer"), false);

  assert.equal(rbac.canAssignRole("owner", "owner"), true);
  assert.equal(rbac.canAssignRole("admin", "member"), true);
  assert.equal(rbac.canAssignRole("admin", "admin"), false);
  assert.equal(rbac.canAssignRole("admin", "owner"), false);
  assert.equal(rbac.canAssignRole("member", "viewer"), false);
  // Self-assignment may never raise the caller's own rank.
  assert.equal(rbac.canAssignRole("admin", "owner", true), false);
  assert.equal(rbac.canAssignRole("member", "admin", true), false);
  assert.equal(rbac.canAssignRole("owner", "owner", true), true);

  assert.equal(rbac.canInviteRole("owner", "admin"), true);
  assert.equal(rbac.canInviteRole("owner", "owner"), false);
  assert.equal(rbac.canInviteRole("admin", "member"), false);
});

test("organization policy denies inactive memberships before permissions", () => {
  for (const status of ["invited", "suspended"]) {
    assert.deepEqual(
      plain(policy.evaluateOrganizationPolicy({ role: "owner", status, permission: "organization.read" })),
      { allowed: false, reason: "inactive-membership" },
    );
  }
  assert.deepEqual(
    plain(policy.evaluateOrganizationPolicy({ role: "viewer", status: "active", permission: "business.delete" })),
    { allowed: false, reason: "missing-permission" },
  );
  assert.deepEqual(
    plain(policy.evaluateOrganizationPolicy({ role: "member", status: "active", permission: "business.create" })),
    { allowed: true, reason: "allowed" },
  );
});

test("requested organization header only accepts a well-formed identifier", () => {
  const uuid = "123e4567-e89b-12d3-a456-426614174000";
  assert.equal(context.requestedOrganization(new Headers({ [context.ORGANIZATION_HEADER]: uuid })), uuid);
  assert.equal(
    context.requestedOrganization(new Headers({ [context.ORGANIZATION_HEADER]: `  ${uuid}  ` })),
    uuid,
  );
  for (const bad of ["", "org-1", "123e4567", `${uuid}extra`, "' or 1=1 --", "../../etc"]) {
    assert.equal(
      context.requestedOrganization(new Headers({ [context.ORGANIZATION_HEADER]: bad })),
      undefined,
      `header ${JSON.stringify(bad)} must be rejected`,
    );
  }
  assert.equal(context.requestedOrganization(new Headers()), undefined);
});

// --- Authorized workspace: identity payload and tenant resolution ---------

function fakeDatabase({ user = { id: "user-a" }, authError = null, requested = null, fallback = null } = {}) {
  const queries = [];
  const client = {
    auth: {
      getUser: async () => ({ data: { user: authError ? null : user }, error: authError }),
    },
    from: (table) => {
      const query = { table, filters: [] };
      queries.push(query);
      const builder = {
        select: () => builder,
        eq: (column, value) => {
          query.filters.push([column, value]);
          return builder;
        },
        order: () => builder,
        limit: () => builder,
        maybeSingle: async () => {
          const isRequested = query.filters.some(([column]) => column === "organization_id");
          const result = isRequested ? requested : fallback;
          return { data: result, error: null };
        },
      };
      return builder;
    },
  };
  return { client, queries };
}

function loadAuthorizedWorkspace(client) {
  return load("lib/auth/authorized-workspace.ts", {
    "@supabase/supabase-js": { createClient: () => client },
  });
}

test("authorized resources are an exact allowlist", () => {
  const { client } = fakeDatabase();
  const auth = loadAuthorizedWorkspace(client);
  for (const resource of auth.AUTHORIZED_RESOURCES) {
    assert.equal(auth.isAuthorizedResource(resource), true, resource);
  }
  for (const bad of ["users", "organizations", "organization_memberships", "Projects", "", "projects "]) {
    assert.equal(auth.isAuthorizedResource(bad), false, JSON.stringify(bad));
  }
});

test("trusted identity payload strips spoofed ownership fields", () => {
  const { client } = fakeDatabase();
  const auth = loadAuthorizedWorkspace(client);
  const payload = auth.trustedIdentityPayload(
    {
      title: "Mine",
      id: "spoofed-id",
      user_id: "user-b",
      organization_id: "org-other",
      created_by: "user-b",
      owner_id: "user-b",
    },
    "user-a",
    "org-a",
  );
  assert.deepEqual(plain(payload), { title: "Mine", user_id: "user-a", organization_id: "org-a" });
  for (const badInput of [null, undefined, "text", 42, ["user_id"]]) {
    assert.deepEqual(plain(auth.trustedIdentityPayload(badInput, "user-a", "org-a")), {
      user_id: "user-a",
      organization_id: "org-a",
    });
  }
});

test("an organization the account is not linked to is never resolved", async () => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.test";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-test-key";
  const orgOther = "123e4567-e89b-12d3-a456-426614174001";
  const { client, queries } = fakeDatabase({ requested: null });
  const auth = loadAuthorizedWorkspace(client);
  assert.equal(await auth.authenticatedDatabase("token", orgOther), null);
  // The membership lookup must be scoped to the session user and active rows.
  assert.deepEqual(queries[0].filters, [
    ["organization_id", orgOther],
    ["user_id", "user-a"],
    ["status", "active"],
  ]);
});

test("linked organization resolves with its role; unlinked account gets none", async () => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.test";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-test-key";
  const orgA = "123e4567-e89b-12d3-a456-426614174000";

  const linked = fakeDatabase({ requested: { role: "admin", status: "active" } });
  const resolved = await loadAuthorizedWorkspace(linked.client).authenticatedDatabase("token", orgA);
  assert.equal(resolved.organizationId, orgA);
  assert.equal(resolved.role, "admin");
  assert.equal(resolved.user.id, "user-a");

  const fallback = fakeDatabase({ fallback: { organization_id: orgA, role: "member" } });
  const defaulted = await loadAuthorizedWorkspace(fallback.client).authenticatedDatabase("token");
  assert.equal(defaulted.organizationId, orgA);
  assert.equal(defaulted.role, "member");
  assert.deepEqual(fallback.queries[0].filters, [
    ["user_id", "user-a"],
    ["status", "active"],
  ]);

  const noMembership = fakeDatabase({ fallback: null });
  assert.equal(await loadAuthorizedWorkspace(noMembership.client).authenticatedDatabase("token"), null);

  const badToken = fakeDatabase({ authError: new Error("invalid token") });
  assert.equal(await loadAuthorizedWorkspace(badToken.client).authenticatedDatabase("bad", orgA), null);
});
