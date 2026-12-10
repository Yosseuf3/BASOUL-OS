import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const migration = await readFile(
  new URL("../supabase/migrations/20260904183500_fix_onboarding_canonical_membership_v191.sql", import.meta.url),
  "utf8",
);
const onboarding = await readFile(new URL("../components/onboarding-form.tsx", import.meta.url), "utf8");

test("organization creation provisions the canonical owner membership atomically", () => {
  assert.match(migration, /create or replace function private\.create_organization_with_owner/);
  assert.match(migration, /insert into public\.organization_memberships\(user_id, organization_id, role, status\)/);
  assert.match(migration, /values \(\(select auth\.uid\(\)\), v_org_id, 'owner', 'active'\)/);
  assert.match(migration, /on conflict \(user_id, organization_id\) do update/);
  assert.match(migration, /return v_org_id/);
});

test("organization creation fails closed without an authenticated user", () => {
  assert.match(migration, /if \(select auth\.uid\(\)\) is null then/);
  assert.match(migration, /raise exception 'Authentication required'/);
  assert.match(migration, /where auth_user_id = \(select auth\.uid\(\)\)/);
});

test("onboarding verifies the exact active membership before redirecting", () => {
  assert.match(onboarding, /if \(busy\) return/);
  assert.match(onboarding, /\.from\("organization_memberships"\)/);
  assert.match(onboarding, /\.eq\("user_id", user\.id\)/);
  assert.match(onboarding, /\.eq\("organization_id", organizationId\)/);
  assert.match(onboarding, /\.eq\("status", "active"\)/);
  assert.match(onboarding, /if \(membershipError \|\| !membership\)/);

  const verification = onboarding.indexOf('.from("organization_memberships")');
  const redirect = onboarding.indexOf('router.replace("/dashboard")');
  assert.ok(verification >= 0 && redirect > verification, "redirect must follow membership verification");
});

test("onboarding does not select an implicit or cross-tenant membership", () => {
  assert.doesNotMatch(onboarding, /\.limit\(1\)/);
  assert.match(onboarding, /\.eq\("organization_id", organizationId\)/);
  assert.match(onboarding, /\.maybeSingle\(\)/);
});
