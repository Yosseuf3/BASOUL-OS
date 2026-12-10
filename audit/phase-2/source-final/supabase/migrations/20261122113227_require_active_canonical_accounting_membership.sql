-- Source-only P2 security correction. No posting, tax, payment or ledger semantics changed.
-- Requires the exact versioned v200 helper body; fail closed against unreviewed drift.
-- CREATE OR REPLACE preserves the existing signature, owner and ACL.
begin;
do $guard$
declare v_body text;
begin
  select replace(prosrc,chr(13),'') into v_body from pg_proc where oid=to_regprocedure('private.has_accounting_capability(uuid,text)');
  if v_body is null or md5(v_body)<>'30d9ed1df8f324e49c76eeed0d8ac86c' then
    raise exception 'Accounting capability body differs from reviewed v200 source; authoritative schema review required';
  end if;
end
$guard$;

create or replace function private.has_accounting_capability(p_org uuid, p_capability text)
returns boolean language sql stable security definer set search_path='' set row_security=off as $$
select private.is_org_member(p_org) and exists(
  select 1 from public.app_users au
  join public.organization_users ou on ou.user_id=au.id and ou.organization_id=p_org and ou.is_active
  join public.user_roles ur on ur.user_id=au.id and ur.organization_id=p_org
  join public.roles r on r.id=ur.role_id and r.organization_id=p_org
  where au.auth_user_id=(select auth.uid()) and au.is_active and (
    r.code in ('owner','admin')
    or (r.code='accountant' and p_capability in ('accounts.read','accounts.write','journals.write','sales.read','sales.write','purchases.read','purchases.write','payments.write','inventory.read','reports.read'))
    or (r.code='member' and p_capability in ('accounts.read','sales.read','sales.write','purchases.read','purchases.write','payments.write','inventory.read','reports.read'))
    or (r.code='viewer' and p_capability in ('accounts.read','sales.read','purchases.read','inventory.read','reports.read'))
  )
) $$;

commit;
