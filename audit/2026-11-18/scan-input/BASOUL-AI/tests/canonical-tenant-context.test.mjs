import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

const tenantSource = await readFile(new URL("../packages/tenant-context/index.ts", import.meta.url), "utf8");
const tenantJavaScript = ts.transpileModule(tenantSource, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const { isCanonicalResourceScope, requireCanonicalTenantContext, TenantContextError } = await import(`data:text/javascript;base64,${Buffer.from(tenantJavaScript).toString("base64")}`);

const authUserId = "10000000-0000-4000-8000-000000000001";
const organizationA = "30000000-0000-4000-8000-000000000001";
const organizationB = "30000000-0000-4000-8000-000000000002";
const authority = (overrides = {}) => ({
  authenticate: async (token) => token === "valid" ? { authUserId } : null,
  findMembership: async (userId, organizationId) => organizationId === organizationA ? { userId, organizationId, role: "member", active: true } : null,
  organizationExists: async (organizationId) => organizationId === organizationA,
  ...overrides,
});
const resolve = (organizationId = organizationA, source = authority()) => requireCanonicalTenantContext({ authorization: "Bearer valid", organizationId }, source);
const rejectsCode = async (promise, code) => assert.rejects(promise, (error) => error instanceof TenantContextError && error.code === code);

test("canonical organization context is explicit and required", async () => {
  await rejectsCode(requireCanonicalTenantContext({ authorization: "Bearer valid" }, authority()), "canonical_organization_required");
});

test("unauthenticated requests are denied", async () => {
  await rejectsCode(requireCanonicalTenantContext({ organizationId: organizationA }, authority()), "authentication_required");
  await rejectsCode(requireCanonicalTenantContext({ authorization: "Bearer invalid", organizationId: organizationA }, authority()), "invalid_authentication");
});

test("inactive membership is denied", async () => {
  await rejectsCode(resolve(organizationA, authority({ findMembership: async (userId, organizationId) => ({ userId, organizationId, role: "viewer", active: false }) })), "active_membership_required");
});

test("membership in a different organization is denied", async () => {
  await rejectsCode(resolve(organizationB), "active_membership_required");
  await rejectsCode(resolve(organizationA, authority({ findMembership: async (userId) => ({ userId, organizationId: organizationB, role: "member", active: true }) })), "organization_context_mismatch");
});

test("authenticated user assertion cannot mismatch", async () => {
  await rejectsCode(requireCanonicalTenantContext({ authorization: "Bearer valid", organizationId: organizationA, assertedAuthUserId: "different" }, authority()), "user_context_mismatch");
});

test("active exact membership is allowed and supplies its role", async () => {
  const context = await resolve(organizationA, authority({ findMembership: async (userId, organizationId) => ({ userId, organizationId, role: "admin", active: true }) }));
  assert.deepEqual(context, { authUserId, organizationId: organizationA, role: "admin" });
});

test("memory reads and writes are scoped by organization and user", async () => {
  const context = await resolve();
  const records = [{ organizationId: organizationA, userId: authUserId }, { organizationId: organizationB, userId: authUserId }, { organizationId: organizationA, userId: "another-user" }];
  assert.equal(records.filter((record) => isCanonicalResourceScope(record, context)).length, 1);
  assert.equal(isCanonicalResourceScope(records[1], context), false);
  const memorySource = await readFile(new URL("../packages/memory/index.ts", import.meta.url), "utf8");
  assert.match(memorySource, /eq\("organization_id", scope\.organizationId\)\.eq\("user_id", scope\.userId\)/);
  assert.match(memorySource, /organization_id: draft\.organizationId, user_id: draft\.userId/);
});

test("legacy R1 organization tables cannot act as runtime authority", async () => {
  const authoritySource = await readFile(new URL("../packages/tenant-context/server.ts", import.meta.url), "utf8");
  const proxySource = await readFile(new URL("../proxy.ts", import.meta.url), "utf8");
  assert.doesNotMatch(authoritySource, /r1_organizations|r1_organization_memberships/);
  assert.match(authoritySource, /organization_memberships/);
  assert.doesNotMatch(authoritySource, /!url \|\| !key \|\| !token/);
  assert.match(authoritySource, /private, no-store/);
  assert.doesNotMatch(authoritySource, /app_users|organization_users/);
  assert.match(authoritySource, /eq\("user_id", userId\)\.eq\("organization_id", organizationId\)\.eq\("status", "active"\)\.maybeSingle\(\)/);
  assert.match(proxySource, /api\/\(\(\?!health/);
});

test("tenant authority contract exposes no organization or membership mutation", async () => {
  const source = await readFile(new URL("../packages/tenant-context/index.ts", import.meta.url), "utf8");
  assert.doesNotMatch(source, /createOrganization|createMembership|selectFirst|defaultOrganization/);
  assert.doesNotMatch(source, /insert\(|update\(|delete\(/);
});

test("runtime has no implicit first-membership selection", async () => {
  const authoritySource = await readFile(new URL("../packages/tenant-context/server.ts", import.meta.url), "utf8");
  assert.doesNotMatch(authoritySource, /\.limit\(1\)|\.order\(|\.single\(\)/);
  assert.match(authoritySource, /\.maybeSingle\(\)/);
});
