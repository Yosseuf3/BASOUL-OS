create or replace function public.accept_organization_invitation(p_token text)
returns uuid
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_inv public.organization_invitations%rowtype;
  v_user uuid := auth.uid();
  v_email text := lower(coalesce(auth.jwt()->>'email',''));
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  select * into v_inv from public.organization_invitations where token=p_token for update;
  if not found then raise exception 'Invitation not found'; end if;
  if v_inv.status <> 'pending' then raise exception 'Invitation is not pending'; end if;
  if v_inv.expires_at <= now() then
    update public.organization_invitations set status='expired' where id=v_inv.id;
    raise exception 'Invitation expired';
  end if;
  if lower(v_inv.email) <> v_email then raise exception 'Invitation email does not match signed-in user'; end if;
  if exists(select 1 from public.roles r where r.id=v_inv.role_id and r.code='owner') then raise exception 'Owner role cannot be granted by invitation'; end if;
  insert into public.organization_users(organization_id,user_id,is_active,joined_at)
  values(v_inv.organization_id,v_user,true,now())
  on conflict (organization_id,user_id) do update set is_active=true;
  insert into public.user_roles(organization_id,user_id,role_id)
  values(v_inv.organization_id,v_user,v_inv.role_id)
  on conflict do nothing;
  update public.organization_invitations set status='accepted',accepted_at=now() where id=v_inv.id;
  return v_inv.organization_id;
end;$$;
revoke all on function public.accept_organization_invitation(text) from public, anon;
grant execute on function public.accept_organization_invitation(text) to authenticated;
