import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const migrationUrl = new URL("../supabase/migrations/202608040001_r1_unified_platform.sql", import.meta.url);
test("unified backend migration is additive and tenant isolated", async () => {
  const sql = await readFile(migrationUrl,"utf8");
  assert.doesNotMatch(sql,/\bdrop\s+(table|schema|database)\b/i);
  for (const table of ["r1_organizations","r1_organization_memberships","r1_memories","r1_memory_preferences","r1_personality_profiles","r1_memory_audit"]) assert.match(sql,new RegExp(`alter table public\\.${table} enable row level security`,`i`));
  assert.match(sql,/organization_id uuid not null/i);
  assert.match(sql,/r1_has_organization_access\(organization_id,user_id\)/i);
  assert.match(sql,/revoke all on public\.r1_organizations[\s\S]*from anon/i);
  assert.match(sql,/grant select,insert on public\.r1_memory_audit to authenticated/i);
  assert.doesNotMatch(sql,/grant [^;]*(update|delete)[^;]*r1_memory_audit to authenticated/i);
  assert.match(sql,/partition by domain,lower\(trim\(content\)\)/i);
  assert.doesNotMatch(sql,/partition by kind|set retention_state='deleted',deleted_at=/i);
});
test("platform membership seed is generated and idempotent", async () => {
  const sql = await readFile(new URL("../supabase/migrations/202608040004_r1_seed_platform_memberships.sql", import.meta.url),"utf8");
  assert.match(sql,/from auth\.users/i);
  assert.match(sql,/on conflict\(organization_id,user_id\) do nothing/i);
  assert.doesNotMatch(sql,/[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/i);
});
