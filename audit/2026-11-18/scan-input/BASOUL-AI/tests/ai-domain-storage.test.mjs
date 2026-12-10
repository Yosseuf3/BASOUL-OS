import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);
const migration = await readFile(new URL("supabase/migrations/202608230001_basoul_ai_canonical_domain_storage.sql", root), "utf8");
const indexes = await readFile(new URL("supabase/migrations/202608230002_basoul_ai_foreign_key_indexes.sql", root), "utf8");
const memory = await readFile(new URL("packages/memory/index.ts", root), "utf8");
const sessions = await readFile(new URL("app/api/sessions/route.ts", root), "utf8");
const conversation = await readFile(new URL("app/api/conversation/route.ts", root), "utf8");

test("AI domain storage is additive and canonical-membership scoped", () => {
  for (const table of ["ai_sessions", "ai_messages", "ai_memories", "ai_personality_profiles"]) {
    assert.match(migration, new RegExp(`create table public\\.${table}`));
    assert.match(migration, new RegExp(`alter table public\\.${table} enable row level security`));
  }
  assert.match(migration, /private\.member_role\(organization_id\) is not null/g);
  assert.match(migration, /user_id=\(select auth\.uid\(\)\)/g);
  assert.match(migration, /enforce_ai_immutable_scope/i);
  assert.match(migration, /new\.organization_id <> old\.organization_id/i);
  assert.doesNotMatch(migration, /drop table|alter table public\.r1_|delete from|truncate/);
});

test("AI domain foreign keys have covering indexes", () => {
  for (const index of ["ai_sessions_user_id_idx", "ai_messages_organization_id_idx", "ai_messages_user_id_idx", "ai_memories_user_id_idx", "ai_personality_profiles_user_id_idx"]) assert.match(indexes, new RegExp(`create index ${index}`));
  assert.doesNotMatch(indexes, /drop|delete|truncate/i);
});

test("legacy R1 tables cannot store new runtime memory", () => {
  assert.match(memory, /from\("ai_memories"\)/);
  const provider = memory.slice(memory.indexOf("export class SupabaseMemoryProvider"));
  assert.doesNotMatch(provider, /r1_memories|r1_organizations|r1_organization_memberships/);
});

test("sessions and messages require exact canonical tenant context", () => {
  assert.match(sessions, /requireCanonicalTenantRequest/);
  assert.match(sessions, /\.eq\("organization_id", tenant\.organizationId\)\.eq\("user_id", tenant\.authUserId\)/);
  assert.match(conversation, /options\.sessionId/);
  assert.match(conversation, /Session not found/);
  assert.match(conversation, /storage\.from\("ai_messages"\)\.insert/);
  assert.match(conversation, /!options\.privateSession/);
});
