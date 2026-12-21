import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";

test("identity resolver uses per-user metadata then email fallback", async () => {
  const identity = await readFile(new URL("../lib/auth/user-identity.ts", import.meta.url), "utf8");
  assert.match(identity, /metadata\.full_name/);
  assert.match(identity, /metadata\.name/);
  assert.match(identity, /emailLocalPart\(email\)/);
  assert.match(identity, /initialsFor\(displayName\)/);
  assert.doesNotMatch(identity, /Yosseuf/);
});

test("signup collects no identity while public sign-up is closed", async () => {
  const signup = await readFile(new URL("../app/signup/page.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(signup, /supabase\.auth\.signUp/);
  assert.doesNotMatch(signup, /الاسم الكامل/);
  assert.doesNotMatch(signup, /full_name/);
  assert.doesNotMatch(signup, /autoComplete="name"/);
  assert.match(signup, /mailto:yosseuf\.radwan@gmail\.com/);
  assert.match(signup, /تسجيل الدخول للمختبرين/);
  assert.match(signup, /Tester sign in/);
});

test("sidebar and executive dashboard resolve the current auth session identity", async () => {
  const switcher = await readFile(new URL("../components/shell/workspace-switcher.tsx", import.meta.url), "utf8");
  const dashboard = await readFile(new URL("../features/dashboard/dashboard-view.tsx", import.meta.url), "utf8");
  assert.match(switcher, /function syncLegacySidebarIdentity/);
  assert.match(switcher, /resolveUserIdentity\(user\)/);
  assert.match(switcher, /syncLegacySidebarIdentity\(data\.session\.user\)/);
  assert.match(switcher, /identity\.displayName/);
  assert.match(switcher, /identity\.initials/);
  assert.match(dashboard, /resolveUserIdentity\(data\.session\.user\)\.displayName/);
  assert.doesNotMatch(dashboard, /userName = "Yosseuf"/);
});

test("authenticated users edit their personal name and manage only their own data from profile settings", async () => {
  const profile = await readFile(new URL("../app/settings/profile/page.tsx", import.meta.url), "utf8");
  const switcher = await readFile(new URL("../components/shell/workspace-switcher.tsx", import.meta.url), "utf8");
  assert.match(profile, /supabase\.auth\.getSession\(\)/);
  assert.match(profile, /supabase\.auth\.updateUser\(\{ data: \{ full_name: normalizedName \} \}\)/);
  assert.match(profile, /resolveUserIdentity\(data\.session\.user\)/);
  assert.match(profile, /value=\{email\} readOnly/);
  // Trust layer (G1): profile may read only the signed-in user's own rows
  // and memberships for export/deletion; it must never write organization
  // data or query unscoped.
  assert.match(profile, /\.eq\("user_id", userId\)/);
  assert.match(profile, /\.eq\("user_id", currentUserId\)/);
  assert.doesNotMatch(profile, /\.from\([^)]*\)\.(insert|update|upsert|delete)\(/);
  assert.doesNotMatch(profile, /service_role|SUPABASE_SERVICE/);
  assert.match(switcher, /\/settings\/profile/);
  assert.match(switcher, /الملف الشخصي/);
  assert.match(switcher, /Personal Profile/);
});
