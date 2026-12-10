-- BASOUL Accounting v1.5.1 — invitation security and performance cleanup
-- Additive hardening only. No accounting data or ledger behavior is changed.

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create index if not exists organization_invitations_invited_by_idx
  on public.organization_invitations(invited_by);
create index if not exists organization_invitations_role_id_idx
  on public.organization_invitations(role_id);

-- Replace invitation RLS policies with initplan-safe auth lookups.
drop policy if exists "team admins can read invitations" on public.organization_invitations;
create policy "team admins can read invitations"
on public.organization_invitations
for select to authenticated
using (
  exists (
    select 1
    from public.user_roles ur
    join public.roles r on r.id = ur.role_id
    where ur.organization_id = organization_invitations.organization_id
      and ur.user_id = (select auth.uid())
      and r.code in ('owner','admin')
  )
);

drop policy if exists "team admins can create invitations" on public.organization_invitations;
create policy "team admins can create invitations"
on public.organization_invitations
for insert to authenticated
with check (
  invited_by = (select auth.uid())
  and exists (
    select 1
    from public.user_roles ur
    join public.roles r on r.id = ur.role_id
    where ur.organization_id = organization_invitations.organization_id
      and ur.user_id = (select auth.uid())
      and r.code in ('owner','admin')
  )
  and exists (
    select 1
    from public.roles target
    where target.id = role_id
      and target.organization_id = organization_invitations.organization_id
      and target.code <> 'owner'
  )
);

drop policy if exists "team admins can update invitations" on public.organization_invitations;
create policy "team admins can update invitations"
on public.organization_invitations
for update to authenticated
using (
  exists (
    select 1
    from public.user_roles ur
    join public.roles r on r.id = ur.role_id
    where ur.organization_id = organization_invitations.organization_id
      and ur.user_id = (select auth.uid())
      and r.code in ('owner','admin')
  )
)
with check (
  exists (
    select 1
    from public.user_roles ur
    join public.roles r on r.id = ur.role_id
    where ur.organization_id = organization_invitations.organization_id
      and ur.user_id = (select auth.uid())
      and r.code in ('owner','admin')
  )
);

-- Keep the externally exposed RPC SECURITY INVOKER.
-- The privileged operation lives in a non-exposed schema and performs all authorization checks itself.
create or replace function private.accept_organization_invitation_secure(p_token text)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public, auth, private
as $$
declare
  v_inv public.organization_invitations%rowtype;
  v_user uuid := auth.uid();
  v_email text;
  v_target_role_code text;
  v_target_role_org uuid;
begin
  if v_user is null then
    raise exception 'Authentication required';
  end if;
  if p_token is null or btrim(p_token) = '' then
    raise exception 'Invitation token is required';
  end if;

  select lower(coalesce(u.email,''))
    into v_email
  from auth.users u
  where u.id = v_user;

  if coalesce(v_email,'') = '' then
    raise exception 'Signed-in user email is unavailable';
  end if;

  select *
    into v_inv
  from public.organization_invitations
  where token = p_token
  for update;

  if not found then
    raise exception 'Invitation not found';
  end if;
  if v_inv.status <> 'pending' then
    raise exception 'Invitation is not pending';
  end if;
  if v_inv.expires_at <= now() then
    update public.organization_invitations
      set status = 'expired'
      where id = v_inv.id;
    raise exception 'Invitation expired';
  end if;
  if lower(v_inv.email) <> v_email then
    raise exception 'Invitation email does not match signed-in user';
  end if;

  select r.code, r.organization_id
    into v_target_role_code, v_target_role_org
  from public.roles r
  where r.id = v_inv.role_id;

  if not found or v_target_role_org is distinct from v_inv.organization_id then
    raise exception 'Invitation role is invalid for this organization';
  end if;
  if v_target_role_code = 'owner' then
    raise exception 'Owner role cannot be granted by invitation';
  end if;

  insert into public.organization_users(organization_id,user_id,is_active,joined_at)
  values(v_inv.organization_id,v_user,true,now())
  on conflict (organization_id,user_id)
  do update set is_active = true;

  insert into public.user_roles(organization_id,user_id,role_id)
  values(v_inv.organization_id,v_user,v_inv.role_id)
  on conflict do nothing;

  update public.organization_invitations
    set status = 'accepted', accepted_at = now()
    where id = v_inv.id and status = 'pending';

  if not found then
    raise exception 'Invitation acceptance race detected';
  end if;

  return v_inv.organization_id;
end;
$$;

revoke all on function private.accept_organization_invitation_secure(text) from public, anon;
grant execute on function private.accept_organization_invitation_secure(text) to authenticated;

create or replace function public.accept_organization_invitation(p_token text)
returns uuid
language sql
security invoker
set search_path = pg_catalog, public, auth, private
as $$
  select private.accept_organization_invitation_secure(p_token)
$$;

revoke all on function public.accept_organization_invitation(text) from public, anon;
grant execute on function public.accept_organization_invitation(text) to authenticated;
