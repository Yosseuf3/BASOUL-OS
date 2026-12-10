create table if not exists public.organization_memberships (
  user_id uuid not null references auth.users(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  role text not null check (role in ('owner','admin','member','viewer')),
  status text not null default 'active' check (status in ('active','inactive','invited')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, organization_id)
);

create index if not exists organization_memberships_org_status_idx
  on public.organization_memberships (organization_id, status, user_id);
create index if not exists organization_memberships_user_status_idx
  on public.organization_memberships (user_id, status, organization_id);

alter table public.organization_memberships enable row level security;

drop policy if exists organization_memberships_select_own on public.organization_memberships;
create policy organization_memberships_select_own
  on public.organization_memberships
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

grant select on public.organization_memberships to authenticated;

insert into public.organization_memberships (user_id, organization_id, role, status)
select
  au.auth_user_id,
  ou.organization_id,
  case
    when bool_or(r.code = 'owner') then 'owner'
    when bool_or(r.code = 'admin') then 'admin'
    else null
  end as canonical_role,
  'active'
from public.organization_users ou
join public.app_users au
  on au.id = ou.user_id
 and au.is_active = true
left join public.user_roles ur
  on ur.user_id = au.id
 and ur.organization_id = ou.organization_id
left join public.roles r
  on r.id = ur.role_id
 and r.organization_id = ou.organization_id
where ou.is_active = true
  and au.auth_user_id is not null
group by au.auth_user_id, ou.organization_id
having bool_or(r.code in ('owner','admin'))
on conflict (user_id, organization_id) do update
set role = excluded.role,
    status = excluded.status,
    updated_at = now();

create or replace function private.canonical_membership_role(p_org uuid)
returns text
language sql
stable
security definer
set search_path to 'public','auth','pg_temp'
set row_security to 'off'
as $$
  select m.role
  from public.organization_memberships m
  where m.user_id = (select auth.uid())
    and m.organization_id = p_org
    and m.status = 'active'
  limit 1
$$;

revoke all on function private.canonical_membership_role(uuid) from public;
grant execute on function private.canonical_membership_role(uuid) to authenticated, service_role;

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
    from public.organization_memberships m
    where m.user_id = (select auth.uid())
      and m.organization_id = p_org
      and m.status = 'active'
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
  select coalesce(private.canonical_membership_role(p_organization_id) = p_role_code, false)
$$;

create or replace function private.can_admin_org(p_org uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public','auth','pg_temp'
set row_security to 'off'
as $$
  select coalesce(private.canonical_membership_role(p_org) in ('owner','admin'), false)
$$;

create or replace function private.can_account_org(p_org uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public','auth','pg_temp'
set row_security to 'off'
as $$
  select coalesce(private.canonical_membership_role(p_org) in ('owner','admin'), false)
$$;
