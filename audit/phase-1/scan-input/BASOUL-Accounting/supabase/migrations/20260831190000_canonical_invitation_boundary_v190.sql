-- BASOUL Accounting v1.9 — canonical invitation boundary hardening
-- Keeps legacy compatibility writes while making canonical organization_memberships
-- the authorization source of truth. No accounting or ledger rows are changed.

-- Preserve the current Accounting role vocabulary for every organization.
insert into public.roles(organization_id,code,name,is_system)
select o.id,v.code,v.name,true
from public.organizations o
cross join (values
  ('admin','Administrator'),
  ('accountant','Accountant'),
  ('viewer','Viewer')
) as v(code,name)
on conflict (organization_id,code) do nothing;

-- Invitation RLS must authorize through the canonical tenant helper. The inviter
-- remains an auth.users identifier because organization_invitations.invited_by
-- references auth.users(id).
drop policy if exists "team admins can create invitations" on public.organization_invitations;
drop policy if exists "team admins can read invitations" on public.organization_invitations;
drop policy if exists "team admins can update invitations" on public.organization_invitations;

create policy "team admins can create invitations"
on public.organization_invitations
for insert to authenticated
with check (
  invited_by = (select auth.uid())
  and private.can_admin_org(organization_invitations.organization_id)
  and exists (
    select 1
    from public.roles target
    where target.id = organization_invitations.role_id
      and target.organization_id = organization_invitations.organization_id
      and target.code in ('admin','viewer')
  )
);

create policy "team admins can read invitations"
on public.organization_invitations
for select to authenticated
using (private.can_admin_org(organization_id));

create policy "team admins can update invitations"
on public.organization_invitations
for update to authenticated
using (private.can_admin_org(organization_id))
with check (private.can_admin_org(organization_id));

-- Privileged implementation lives in the non-exposed private schema. It resolves
-- auth.users.id -> app_users.id for legacy compatibility writes, and writes the
-- canonical auth-user membership in the same transaction.
create or replace function private.accept_organization_invitation_secure(p_token text)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public, auth, private
as $$
declare
  v_inv public.organization_invitations%rowtype;
  v_auth_user uuid := auth.uid();
  v_app_user uuid;
  v_email text;
  v_target_role_code text;
  v_target_role_org uuid;
  v_canonical_role text;
begin
  if v_auth_user is null then
    raise exception 'Authentication required';
  end if;
  if p_token is null or btrim(p_token) = '' then
    raise exception 'Invitation token is required';
  end if;

  select au.id
    into v_app_user
  from public.app_users au
  where au.auth_user_id = v_auth_user
    and au.is_active = true;

  if v_app_user is null then
    raise exception 'Application user not found';
  end if;

  select lower(coalesce(u.email,''))
    into v_email
  from auth.users u
  where u.id = v_auth_user;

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
      set status='expired'
      where id=v_inv.id;
    raise exception 'Invitation expired';
  end if;
  if lower(v_inv.email) <> v_email then
    raise exception 'Invitation email does not match signed-in user';
  end if;

  select r.code,r.organization_id
    into v_target_role_code,v_target_role_org
  from public.roles r
  where r.id=v_inv.role_id;

  if not found or v_target_role_org is distinct from v_inv.organization_id then
    raise exception 'Invitation role is invalid for this organization';
  end if;

  v_canonical_role := case v_target_role_code
    when 'admin' then 'admin'
    when 'viewer' then 'viewer'
    when 'accountant' then null
    else null
  end;

  if v_target_role_code='owner' then
    raise exception 'Owner role cannot be granted by invitation';
  end if;
  if v_target_role_code='accountant' then
    raise exception 'Accountant invitation is disabled until canonical capability mapping is approved';
  end if;
  if v_canonical_role is null then
    raise exception 'Invitation role has no canonical mapping';
  end if;

  insert into public.organization_users(organization_id,user_id,is_active,joined_at)
  values(v_inv.organization_id,v_app_user,true,now())
  on conflict (organization_id,user_id)
  do update set is_active=true;

  insert into public.user_roles(organization_id,user_id,role_id)
  values(v_inv.organization_id,v_app_user,v_inv.role_id)
  on conflict do nothing;

  insert into public.organization_memberships(user_id,organization_id,role,status)
  values(v_auth_user,v_inv.organization_id,v_canonical_role,'active')
  on conflict (user_id,organization_id)
  do update set role=excluded.role,status='active',updated_at=now();

  update public.organization_invitations
    set status='accepted',accepted_at=now()
    where id=v_inv.id and status='pending';

  if not found then
    raise exception 'Invitation acceptance race detected';
  end if;

  return v_inv.organization_id;
end;
$$;

revoke all on function private.accept_organization_invitation_secure(text) from public, anon, authenticated;
grant execute on function private.accept_organization_invitation_secure(text) to authenticated;

-- Exposed RPC remains SECURITY INVOKER; the private function performs the
-- privileged operation after authenticating and validating the invitation.
create or replace function public.accept_organization_invitation(p_token text)
returns uuid
language sql
security invoker
set search_path = pg_catalog, public, auth, private
as $$
  select private.accept_organization_invitation_secure(p_token)
$$;

revoke all on function public.accept_organization_invitation(text) from public, anon, authenticated;
grant execute on function public.accept_organization_invitation(text) to authenticated;
