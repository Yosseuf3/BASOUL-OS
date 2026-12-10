-- Production migration 20260926131618: mobile_transactional_capability_hardening_v200
-- Keep database authorization aligned with lib/accounting-capabilities.ts and mobile/lib/accounting-capabilities.ts.

create or replace function private.has_accounting_capability(p_org uuid, p_capability text)
returns boolean language sql stable security definer set search_path='' set row_security=off as $$
select exists(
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
revoke execute on function private.has_accounting_capability(uuid,text) from public,anon;
grant execute on function private.has_accounting_capability(uuid,text) to authenticated,service_role;

drop policy if exists contacts_org_write_insert on public.contacts;
drop policy if exists contacts_org_write_update on public.contacts;
drop policy if exists contacts_org_write_delete on public.contacts;
create policy contacts_org_write_insert on public.contacts for insert to authenticated with check ((type in ('customer','both') and private.has_accounting_capability(organization_id,'sales.write')) or (type in ('supplier','both') and private.has_accounting_capability(organization_id,'purchases.write')));
create policy contacts_org_write_update on public.contacts for update to authenticated using (private.has_accounting_capability(organization_id,'sales.write') or private.has_accounting_capability(organization_id,'purchases.write')) with check ((type in ('customer','both') and private.has_accounting_capability(organization_id,'sales.write')) or (type in ('supplier','both') and private.has_accounting_capability(organization_id,'purchases.write')));
create policy contacts_org_write_delete on public.contacts for delete to authenticated using (private.has_accounting_capability(organization_id,'sales.write') or private.has_accounting_capability(organization_id,'purchases.write'));

drop policy if exists sales_invoices_org_write_insert on public.sales_invoices;
drop policy if exists sales_invoices_org_write_update on public.sales_invoices;
drop policy if exists sales_invoices_org_write_delete on public.sales_invoices;
create policy sales_invoices_org_write_insert on public.sales_invoices for insert to authenticated with check (private.has_accounting_capability(organization_id,'sales.write'));
create policy sales_invoices_org_write_update on public.sales_invoices for update to authenticated using (private.has_accounting_capability(organization_id,'sales.write')) with check (private.has_accounting_capability(organization_id,'sales.write'));
create policy sales_invoices_org_write_delete on public.sales_invoices for delete to authenticated using (private.has_accounting_capability(organization_id,'sales.write'));
drop policy if exists sales_invoice_lines_org_member on public.sales_invoice_lines;
create policy sales_invoice_lines_org_write on public.sales_invoice_lines for all to authenticated using (exists(select 1 from public.sales_invoices si where si.id=invoice_id and private.has_accounting_capability(si.organization_id,'sales.write'))) with check (exists(select 1 from public.sales_invoices si where si.id=invoice_id and private.has_accounting_capability(si.organization_id,'sales.write')));

drop policy if exists purchase_invoices_org_write_insert on public.purchase_invoices;
drop policy if exists purchase_invoices_org_write_update on public.purchase_invoices;
drop policy if exists purchase_invoices_org_write_delete on public.purchase_invoices;
create policy purchase_invoices_org_write_insert on public.purchase_invoices for insert to authenticated with check (private.has_accounting_capability(organization_id,'purchases.write'));
create policy purchase_invoices_org_write_update on public.purchase_invoices for update to authenticated using (private.has_accounting_capability(organization_id,'purchases.write')) with check (private.has_accounting_capability(organization_id,'purchases.write'));
create policy purchase_invoices_org_write_delete on public.purchase_invoices for delete to authenticated using (private.has_accounting_capability(organization_id,'purchases.write'));
drop policy if exists purchase_invoice_lines_org_member on public.purchase_invoice_lines;
create policy purchase_invoice_lines_org_write on public.purchase_invoice_lines for all to authenticated using (exists(select 1 from public.purchase_invoices pi where pi.id=invoice_id and private.has_accounting_capability(pi.organization_id,'purchases.write'))) with check (exists(select 1 from public.purchase_invoices pi where pi.id=invoice_id and private.has_accounting_capability(pi.organization_id,'purchases.write')));

drop policy if exists payments_org_write_insert on public.payments;
drop policy if exists payments_org_write_update on public.payments;
drop policy if exists payments_org_write_delete on public.payments;
create policy payments_org_write_insert on public.payments for insert to authenticated with check (private.has_accounting_capability(organization_id,'payments.write'));
create policy payments_org_write_update on public.payments for update to authenticated using (private.has_accounting_capability(organization_id,'payments.write')) with check (private.has_accounting_capability(organization_id,'payments.write'));
create policy payments_org_write_delete on public.payments for delete to authenticated using (private.has_accounting_capability(organization_id,'payments.write'));
drop policy if exists payment_allocations_org_member on public.payment_allocations;
create policy payment_allocations_org_write on public.payment_allocations for all to authenticated using (exists(select 1 from public.payments p where p.id=payment_id and private.has_accounting_capability(p.organization_id,'payments.write'))) with check (exists(select 1 from public.payments p where p.id=payment_id and private.has_accounting_capability(p.organization_id,'payments.write')));

revoke execute on function public.post_sales_invoice(uuid,uuid), public.post_purchase_invoice(uuid,uuid), public.post_payment(uuid,uuid), public.create_and_post_sales_invoice(uuid,uuid,uuid,date,date,text,text,jsonb,uuid), public.create_and_post_sales_receipt(uuid,uuid,uuid,text,date,uuid,numeric,text,uuid), public.create_and_post_general_disbursement(uuid,uuid,text,date,uuid,text,text,text,jsonb,uuid) from public,anon;
grant execute on function public.post_sales_invoice(uuid,uuid), public.post_purchase_invoice(uuid,uuid), public.post_payment(uuid,uuid), public.create_and_post_sales_invoice(uuid,uuid,uuid,date,date,text,text,jsonb,uuid), public.create_and_post_sales_receipt(uuid,uuid,uuid,text,date,uuid,numeric,text,uuid), public.create_and_post_general_disbursement(uuid,uuid,text,date,uuid,text,text,text,jsonb,uuid) to authenticated,service_role;
