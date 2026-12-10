-- NON-PRODUCTION VALIDATION ROLLBACK REFERENCE ONLY.
-- Do not run against Production. Production rollback must be generated from
-- the exact Production preflight definitions captured immediately before cutover.

begin;

create or replace function private.is_org_member(p_org uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public','auth','pg_temp'
set row_security to 'off'
as $$
  select exists (
    select 1
    from public.organization_users ou
    join public.app_users au on au.id = ou.user_id
    where ou.organization_id = p_org
      and ou.is_active = true
      and au.is_active = true
      and au.auth_user_id = (select auth.uid())
  )
$$;

create or replace function private.has_org_role(p_organization_id uuid, p_role_code text)
returns boolean
language sql
stable
security definer
set search_path to 'public','auth','pg_temp'
set row_security to 'off'
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.roles r on r.id = ur.role_id
    join public.app_users au on au.id = ur.user_id
    where ur.organization_id = p_organization_id
      and r.organization_id = p_organization_id
      and r.code = p_role_code
      and au.auth_user_id = (select auth.uid())
      and au.is_active = true
  )
$$;

create or replace function private.can_admin_org(p_org uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public','auth','pg_temp'
set row_security to 'off'
as $$
  select public.has_org_role(p_org,'owner') or public.has_org_role(p_org,'admin')
$$;

create or replace function private.can_account_org(p_org uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public','auth','pg_temp'
set row_security to 'off'
as $$
  select public.can_admin_org(p_org) or public.has_org_role(p_org,'accountant')
$$;

revoke select on public.organization_memberships from authenticated;
drop policy if exists organization_memberships_select_own on public.organization_memberships;
drop function if exists private.canonical_membership_role(uuid);
drop table if exists public.organization_memberships;

commit;
