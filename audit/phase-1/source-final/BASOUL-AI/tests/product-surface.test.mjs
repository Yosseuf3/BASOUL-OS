import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);
const workspace = await readFile(new URL("app/basoul-ai-workspace.tsx", root), "utf8");
const auth = await readFile(new URL("app/basoul-auth.ts", root), "utf8");
const page = await readFile(new URL("app/page.tsx", root), "utf8");
const tenantServer = await readFile(new URL("packages/tenant-context/server.ts", root), "utf8");
const styles = await readFile(new URL("app/basoul-product.css", root), "utf8");

test("BASOUL AI is the customer-facing product identity", () => {
  assert.match(page, /BasoulAIWorkspace/);
  assert.doesNotMatch(page, /R1Workspace|BASOUL AI · R1/);
  assert.match(workspace, /BASOUL AI/);
  assert.match(workspace, /Home.*Chat.*Live.*Vision.*Memory.*Actions/);
});

test("product requires authentication and explicit organization selection", () => {
  assert.match(workspace, /auth\.auth\.getSession/);
  assert.match(workspace, /signInWithPassword/);
  assert.match(auth, /organization_memberships/);
  assert.match(auth, /\.eq\("user_id", session\.user\.id\)/);
  assert.match(auth, /\.eq\("status", "active"\)/);
  assert.match(workspace, /if \(!organization\) return <OrganizationGate/);
  assert.doesNotMatch(workspace, /organizations\[0\]|memberships\[0\]|selectFirst/);
});

test("every connected AI request carries canonical tenant credentials", () => {
  assert.match(auth, /Authorization: `Bearer \$\{session\.access_token\}`/);
  assert.match(auth, /x-basoul-organization-id/);
  assert.match(workspace, /headers: \{ "content-type": "application\/json", \.\.\.headers \}/);
  assert.match(workspace, /fetch\("\/api\/memory", \{ headers \}\)/);
});

test("deployed compatibility variables point to the same canonical authority", () => {
  assert.match(page, /BASOUL_CANONICAL_SUPABASE_URL \?\? process\.env\.R1_SUPABASE_URL/);
  assert.match(tenantServer, /BASOUL_CANONICAL_SUPABASE_URL \?\? env\.R1_SUPABASE_URL/);
  assert.doesNotMatch(tenantServer, /r1_organizations|r1_organization_memberships/);
});

test("Arabic, RTL, responsive and accessibility mechanics are product contracts", () => {
  assert.match(workspace, /document\.documentElement\.dir = locale === "ar" \? "rtl" : "ltr"/);
  assert.match(workspace, /الرئيسية/);
  assert.match(workspace, /skip-link/);
  assert.match(workspace, /aria-live="polite"/);
  assert.match(styles, /@media\(max-width:620px\)/);
  assert.match(styles, /prefers-reduced-motion/);
  assert.match(styles, /forced-colors/);
});

test("locale changes preserve the explicit active tenant context", () => {
  assert.doesNotMatch(workspace, /\[auth, session, t\.error\]/);
  assert.match(workspace, /\[auth, session\]/);
});
