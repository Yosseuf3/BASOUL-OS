import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import ts from "typescript";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (path) => readFileSync(resolve(root, path), "utf8");
function loadModule(path) {
  const js = ts.transpileModule(read(path), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const compiled = { exports: {} };
  runInNewContext(js, { module: compiled, exports: compiled.exports, require: () => { throw new Error("no imports expected"); } });
  return compiled.exports;
}
// Synthetic organization id only — no real tenant data in tests.
const ORG = "11111111-2222-3333-4444-555555555555";

test("logo validation: png/jpg/webp up to 2MB, svg and oversize rejected", () => {
  const logo = loadModule("lib/organizations/logo.ts");
  assert.equal(logo.validateOrganizationLogoFile({ type: "image/png", size: 1000 }), null);
  assert.equal(logo.validateOrganizationLogoFile({ type: "image/jpeg", size: 2 * 1024 * 1024 }), null);
  assert.equal(logo.validateOrganizationLogoFile({ type: "image/webp", size: 5 }), null);
  assert.equal(logo.validateOrganizationLogoFile({ type: "image/svg+xml", size: 1000 }), "LOGO_TYPE_UNSUPPORTED");
  assert.equal(logo.validateOrganizationLogoFile({ type: "image/png", size: 2 * 1024 * 1024 + 1 }), "LOGO_TOO_LARGE");
  assert.equal(logo.validateOrganizationLogoFile({ type: "image/png", size: 0 }), "LOGO_EMPTY");
  assert.equal(logo.organizationLogoPath(ORG, "image/jpeg"), `${ORG}/logo.jpg`);
  assert.equal(logo.organizationLogoPath("../etc", "image/png"), null);
  assert.deepEqual([...logo.organizationLogoSiblingPaths(ORG, `${ORG}/logo.png`)].sort(),
    [`${ORG}/logo.jpg`, `${ORG}/logo.webp`]);
});

test("migration isolates logos per organization, owner-only writes", () => {
  const sql = read("supabase/migrations/20270101120000_organization_logo.sql");
  assert.match(sql, /add column if not exists logo_path/);
  assert.match(sql, /'organization-logos', 'organization-logos', false, 2097152/); // private, 2MB
  assert.match(sql, /array\['image\/png', 'image\/jpeg', 'image\/webp'\]/);
  assert.doesNotMatch(sql, /svg/);
  // read = members of that org; insert/update/delete = owner (manage_organization)
  assert.match(sql, /organization_logo_select[\s\S]*?has_permission\(\(\(storage\.foldername\(name\)\)\[1\]\)::uuid, 'read'\)/);
  for (const op of ["insert", "update", "delete"]) {
    assert.match(sql, new RegExp(`organization_logo_${op}[\\s\\S]*?has_permission\\(\\(\\(storage\\.foldername\\(name\\)\\)\\[1\\]\\)::uuid, 'manage_organization'\\)`));
  }
  assert.match(sql, /guard_organization_logo/);
  assert.match(sql, /split_part\(new\.logo_path, '\/', 1\) <> old\.id::text/);
});

test("web settings uploads/replaces/removes with preview and Arabic limits", () => {
  const page = read("app/settings/organization/page.tsx");
  assert.match(page, /accept="image\/png,image\/jpeg,image\/webp"/);
  assert.match(page, /لوجو المنشأة/);
  assert.match(page, /2 ميجابايت/);
  assert.match(page, /uploadOrganizationLogo/);
  assert.match(page, /deleteOrganizationLogo/);
  assert.match(page, /<img src=\{logoUrl\}/);
  const settings = read("lib/organizations/settings.ts");
  assert.match(settings, /createSignedUrl\(organization\.logo_path, 3600\)/);
  assert.match(settings, /upsert: true/);
});

test("mobile shows real logo after app logo, monogram only as fallback", () => {
  const service = read("mobile/src/services/organizations.ts");
  assert.match(service, /organizations!inner\(id,name,logo_path\)/);
  assert.match(service, /createSignedUrls\(logoPaths, 3600\)/);
  const bar = read("mobile/src/organizations/OrganizationBar.tsx");
  assert.match(bar, /selected\.logoUrl && failedLogoUrl !== selected\.logoUrl/);
  assert.match(bar, /onError=/);
  assert.match(bar, /organizationMonogram\(selected\.name\)/);
});
