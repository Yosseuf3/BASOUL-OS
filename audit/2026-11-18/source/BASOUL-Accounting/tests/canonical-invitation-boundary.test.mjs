import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const migration = await readFile(new URL("../supabase/migrations/20260831190000_canonical_invitation_boundary_v190.sql", import.meta.url), "utf8");
const route = await readFile(new URL("../app/api/team/invitations/route.ts", import.meta.url), "utf8");

test("invitation acceptance resolves auth user to legacy app user before compatibility writes", () => {
  assert.match(migration, /where au\.auth_user_id = v_auth_user/);
  assert.match(migration, /values\(v_inv\.organization_id,v_app_user,true,now\(\)\)/);
  assert.match(migration, /values\(v_inv\.organization_id,v_app_user,v_inv\.role_id\)/);
});

test("accepted invitation writes canonical auth-user membership", () => {
  assert.match(migration, /insert into public\.organization_memberships\(user_id,organization_id,role,status\)/);
  assert.match(migration, /values\(v_auth_user,v_inv\.organization_id,v_canonical_role,'active'\)/);
});

test("public invitation RPC is not security definer", () => {
  const wrapper = migration.slice(migration.indexOf("create or replace function public.accept_organization_invitation"));
  assert.match(wrapper, /security invoker/);
  assert.doesNotMatch(wrapper, /security definer/);
  assert.match(wrapper, /grant execute on function public\.accept_organization_invitation\(text\) to authenticated/);
});

test("accountant invitations remain fail closed until canonical mapping is approved", () => {
  assert.match(migration, /v_target_role_code='accountant'/);
  assert.match(route, /role\.code==="accountant"/);
  assert.match(route, /status:409/);
  assert.doesNotMatch(migration, /when 'accountant' then 'member'/);
});

test("invitation creation only permits canonical admin and viewer mappings", () => {
  assert.match(route, /\["admin","viewer"\]\.includes\(role\.code\)/);
  assert.match(migration, /target\.code in \('admin','viewer'\)/);
});
