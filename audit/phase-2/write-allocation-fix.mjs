import fs from'node:fs';import path from'node:path';import crypto from'node:crypto';const base=import.meta.dirname,ev=path.join(base,'evidence'),{worktree}=JSON.parse(fs.readFileSync(path.join(ev,'baseline.json'))),catalog=JSON.parse(fs.readFileSync(path.join(ev,'local-catalog.json'))),old=catalog.policies.find(x=>x.policyname==='payment_allocations_org_write'&&x.tablename==='payment_allocations'),md5=x=>crypto.createHash('md5').update(x.replace(/\r/g,'')).digest('hex');
const predicate=`exists (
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
)`;
const file=fs.readdirSync(path.join(worktree,'supabase/migrations')).find(x=>x.endsWith('_enforce_allocation_invoice_organization.sql'));if(!file)throw Error('CLI migration missing');
const sql=`-- Narrow the versioned direct-write policy; financial posting functions are untouched.
-- Existing records and financial amounts are not rewritten.
begin;
do $guard$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname='public' and tablename='payment_allocations'
      and policyname='payment_allocations_org_write' and cmd='ALL'
      and roles=array['authenticated']::name[] and permissive='PERMISSIVE'
      and md5(replace(qual,chr(13),''))='${md5(old.qual)}'
      and md5(replace(with_check,chr(13),''))='${md5(old.with_check)}'
  ) then
    raise exception 'Allocation policy differs from reviewed v200 source; authoritative schema review required';
  end if;
end
$guard$;

alter policy payment_allocations_org_write on public.payment_allocations
using (${predicate})
with check (${predicate});

commit;
`;
fs.writeFileSync(path.join(worktree,'supabase/migrations',file),sql);fs.writeFileSync(path.join(ev,'allocation-fix-provenance.json'),JSON.stringify({path:'supabase/migrations/'+file,source:'supabase/migrations/20260926131618_mobile_transactional_capability_hardening_v200.sql',oldPolicy:old,expectedQualMd5:md5(old.qual),expectedCheckMd5:md5(old.with_check),change:'Require allocation target invoices to belong to the payment organization; preserve ALL command, authenticated role and existing financial routines.',productionApplied:false},null,2));console.log(file);
