import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const source = await readFile(new URL("../lib/canonical-membership.ts", import.meta.url), "utf8");

test("canonical membership requires explicit organization context", () => {
  assert.match(source, /requestedOrganizationId: string/);
  assert.match(source, /\.eq\("organization_id", requestedOrganizationId\)/);
  assert.match(source, /\.eq\("user_id", user\.id\)/);
  assert.match(source, /\.eq\("status", "active"\)/);
});

test("canonical membership never selects an implicit first organization", () => {
  assert.doesNotMatch(source, /\.limit\(1\)/);
  assert.doesNotMatch(source, /organization_users/);
  assert.doesNotMatch(source, /app_users/);
});

test("accounting write capability fails closed for member and viewer", () => {
  assert.match(source, /role === "owner" \|\| role === "admin"/);
  assert.doesNotMatch(source, /role === "member"/);
  assert.doesNotMatch(source, /role === "viewer"/);
});
