import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import ts from "typescript";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (path) => readFileSync(resolve(root, path), "utf8");
function loadCore() {
  const js = ts.transpileModule(read("mobile/src/features/administration/ownerAdminCore.ts"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;
  const compiled = { exports: {} };
  runInNewContext(js, { module: compiled, exports: compiled.exports, require: () => ({}) });
  return compiled.exports;
}
// Synthetic ids only — no real tenant data in tests.
const ORG = "11111111-2222-3333-4444-555555555555";
const OWNER = "aaaaaaaa-1111-2222-3333-444444444444";
const OTHER = "bbbbbbbb-1111-2222-3333-444444444444";

test("owner guard: only the owner opens mobile administration", () => {
  const core = loadCore();
  assert.equal(core.canOpenOwnerAdministration("owner"), true);
  for (const role of ["admin", "member", "viewer"]) {
    assert.equal(core.canOpenOwnerAdministration(role), false, role);
  }
  // Actions never target the owner themselves or another owner.
  assert.equal(core.canManageTargetMember("owner", OWNER, { user_id: OTHER, role: "member" }), true);
  assert.equal(core.canManageTargetMember("owner", OWNER, { user_id: OWNER, role: "owner" }), false);
  assert.equal(core.canManageTargetMember("owner", OWNER, { user_id: OTHER, role: "owner" }), false);
  assert.equal(core.canManageTargetMember("admin", OWNER, { user_id: OTHER, role: "member" }), false);
  // Ownership is never assignable: managed roles exclude owner (Edge Function parity).
  assert.deepEqual([...core.MANAGED_MEMBER_ROLES], ["admin", "member", "viewer"]);
  assert.equal(core.isValidInviteEmail("member@example.com"), true);
  assert.equal(core.isValidInviteEmail("not-an-email"), false);
});

test("mobile logo rules match the web bucket contract", () => {
  const core = loadCore();
  assert.equal(core.ORGANIZATION_LOGO_BUCKET, "organization-logos");
  assert.equal(core.validateOrganizationLogoFile({ type: "image/png", size: 1000 }), null);
  assert.equal(core.validateOrganizationLogoFile({ type: "image/svg+xml", size: 1000 }), "LOGO_TYPE_UNSUPPORTED");
  assert.equal(core.validateOrganizationLogoFile({ type: "image/png", size: 2 * 1024 * 1024 + 1 }), "LOGO_TOO_LARGE");
  assert.equal(core.organizationLogoPath(ORG, "image/webp"), `${ORG}/logo.webp`);
  assert.equal(core.organizationLogoPath("../etc", "image/png"), null);
  assert.deepEqual([...core.organizationLogoSiblingPaths(ORG, `${ORG}/logo.png`)].sort(),
    [`${ORG}/logo.jpg`, `${ORG}/logo.webp`]);
});

test("administration cards are pressable owner entry points, not badges", () => {
  const hub = read("mobile/src/features/administration/AdministrationScreen.tsx");
  assert.match(hub, /hasMobilePermission\(role, "manage_organization"\)/);
  assert.match(hub, /canOpenOwnerAdministration\(role\)/);
  assert.match(hub, /<Pressable accessibilityRole="button" accessibilityLabel=\{t\(`فتح \$\{title\}`, `Open \$\{title\}`\)\}/);
  assert.match(hub, /onPress=\{\(\) => setView\(target\)\}/);
  assert.match(hub, /isOwner && view === "members"/);
  assert.match(hub, /isOwner && view === "settings"/);
  // The old dead end is gone: no "manage members from the web" copy.
  assert.doesNotMatch(hub, /من واجهة الويب/);
  const app = read("mobile/App.tsx");
  assert.match(app, /<AdministrationScreen context=\{organization!\.selected!\} role=\{organization!\.selected!\.role\}/);
});

test("every owner service operation revalidates owner role before acting", () => {
  const service = read("mobile/src/services/ownerAdministration.ts");
  assert.match(service, /validateOrganizationContext\(context, "manage_organization"\)/);
  assert.match(service, /active\.role !== "owner"/);
  const operations = [
    "loadOwnerMembers", "inviteOwnerMember", "changeOwnerMemberRole", "deactivateOwnerMember",
    "removeOwnerMember", "revokeOwnerInvitation", "loadOwnerOrganizationSettings",
    "saveOwnerOrganizationSettings", "uploadOwnerOrganizationLogo", "deleteOwnerOrganizationLogo",
  ];
  for (const operation of operations) {
    const body = service.slice(service.indexOf(`export async function ${operation}`));
    assert.match(body.slice(0, 400), /await assertOwner\(context\)/, operation);
  }
  // Same secure Edge Function as the web; no service role on device.
  assert.match(service, /functions\.invoke\("organization-admin"/);
  assert.doesNotMatch(service, /service_role|SUPABASE_SERVICE/);
  for (const action of ["list", "invite", "change_role", "deactivate", "remove", "revoke"]) {
    assert.match(service, new RegExp(`action: "${action}"`), action);
  }
  // Self-demotion/removal is refused in the service, not only hidden in UI.
  assert.match(service, /userId === active\.userId/);
});

test("settings screen edits profile and uploads/replaces/deletes the real logo", () => {
  const screen = read("mobile/src/features/administration/OrganizationSettingsScreen.tsx");
  assert.match(screen, /expo-document-picker/);
  assert.match(screen, /type: \["image\/png", "image\/jpeg", "image\/webp"\]/);
  assert.match(screen, /uploadOwnerOrganizationLogo/);
  assert.match(screen, /deleteOwnerOrganizationLogo/);
  assert.match(screen, /saveOwnerOrganizationSettings/);
  assert.match(screen, /2 ميجابايت/);
  // Name and slug read-only, exactly as the web settings page.
  assert.match(screen, /value=\{settings\.organizationName\} editable=\{false\}/);
  assert.match(screen, /value=\{settings\.organizationSlug\} editable=\{false\}/);
  const service = read("mobile/src/services/ownerAdministration.ts");
  assert.match(service, /from\("organization_profiles"\)\.upsert\(/);
  assert.match(service, /upload\(path, body, \{ upsert: true, contentType: type/);
  assert.match(service, /update\(\{ logo_path: path \}\)/);
  assert.match(service, /update\(\{ logo_path: null \}\)/);
  assert.match(service, /createSignedUrl\(organization\.logo_path, 3600\)/);
});

test("members screen invites, changes roles, deactivates, removes, revokes", () => {
  const screen = read("mobile/src/features/administration/MembersScreen.tsx");
  for (const call of [
    "loadOwnerMembers", "inviteOwnerMember", "changeOwnerMemberRole",
    "deactivateOwnerMember", "removeOwnerMember", "revokeOwnerInvitation",
  ]) assert.match(screen, new RegExp(call), call);
  assert.match(screen, /canManageTargetMember\(context\.role, context\.userId, member\)/);
  assert.match(screen, /Alert\.alert/); // destructive actions confirm first
  assert.match(screen, /لا يمكن دعوة مالك آخر/);
});
