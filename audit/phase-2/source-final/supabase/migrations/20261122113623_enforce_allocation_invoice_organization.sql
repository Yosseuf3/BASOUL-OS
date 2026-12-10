-- Narrow the versioned direct-write policy; financial posting functions are untouched.
-- Existing records and financial amounts are not rewritten.
begin;
do $guard$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname='public' and tablename='payment_allocations'
      and policyname='payment_allocations_org_write' and cmd='ALL'
      and roles=array['authenticated']::name[] and permissive='PERMISSIVE'
      and md5(replace(qual,chr(13),''))='08a55c78bb10100714a319ec5fd598f1'
      and md5(replace(with_check,chr(13),''))='08a55c78bb10100714a319ec5fd598f1'
  ) then
    raise exception 'Allocation policy differs from reviewed v200 source; authoritative schema review required';
  end if;
end
$guard$;

alter policy payment_allocations_org_write on public.payment_allocations
using (exists (
  select 1 from public.payments p
  where p.id=payment_id
    and private.has_accounting_capability(p.organization_id,'payments.write')
    and (sales_invoice_id is null or exists (
      select 1 from public.sales_invoices si
      where si.id=sales_invoice_id and si.organization_id=p.organization_id
    ))
    and (purchase_invoice_id is null or exists (
      select 1 from public.purchase_invoices pi
      where pi.id=purchase_invoice_id and pi.organization_id=p.organization_id
    ))
))
with check (exists (
  select 1 from public.payments p
  where p.id=payment_id
    and private.has_accounting_capability(p.organization_id,'payments.write')
    and (sales_invoice_id is null or exists (
      select 1 from public.sales_invoices si
      where si.id=sales_invoice_id and si.organization_id=p.organization_id
    ))
    and (purchase_invoice_id is null or exists (
      select 1 from public.purchase_invoices pi
      where pi.id=purchase_invoice_id and pi.organization_id=p.organization_id
    ))
));

commit;
