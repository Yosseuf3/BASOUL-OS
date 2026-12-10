alter table public.items
  add column if not exists minimum_stock numeric(20,6) not null default 0,
  add column if not exists reorder_point numeric(20,6) not null default 0,
  add column if not exists safety_stock numeric(20,6) not null default 0;

do $$ begin
  if not exists(select 1 from pg_constraint where conname='items_stock_thresholds_nonnegative') then
    alter table public.items add constraint items_stock_thresholds_nonnegative
      check (minimum_stock>=0 and reorder_point>=0 and safety_stock>=0);
  end if;
end $$;

create or replace view public.inventory_availability_v
with (security_invoker=true) as
with on_hand as (
  select i.organization_id,i.id item_id,i.sku,i.name_en,i.name_ar,i.uom,
         i.minimum_stock,i.reorder_point,i.safety_stock,
         coalesce(sum(m.quantity),0)::numeric(20,6) on_hand
  from public.items i
  left join public.inventory_movements m on m.item_id=i.id and m.organization_id=i.organization_id
  where i.track_inventory=true and i.is_active=true
  group by i.organization_id,i.id,i.sku,i.name_en,i.name_ar,i.uom,i.minimum_stock,i.reorder_point,i.safety_stock
), reserved as (
  select so.organization_id,sol.item_id,coalesce(sum(sol.quantity),0)::numeric(20,6) reserved_qty
  from public.sales_orders so join public.sales_order_lines sol on sol.order_id=so.id
  where so.status='confirmed' and sol.item_id is not null
  group by so.organization_id,sol.item_id
)
select o.organization_id,o.item_id,o.sku,o.name_en,o.name_ar,o.uom,
       o.minimum_stock,o.reorder_point,o.safety_stock,o.on_hand,
       coalesce(r.reserved_qty,0)::numeric(20,6) reserved_qty,
       (o.on_hand-coalesce(r.reserved_qty,0))::numeric(20,6) available_qty,
       case
         when (o.on_hand-coalesce(r.reserved_qty,0))<=0 then 'out_of_stock'
         when (o.on_hand-coalesce(r.reserved_qty,0))<=o.safety_stock and o.safety_stock>0 then 'critical'
         when (o.on_hand-coalesce(r.reserved_qty,0))<=greatest(o.reorder_point,o.minimum_stock) and greatest(o.reorder_point,o.minimum_stock)>0 then 'reorder'
         else 'healthy'
       end alert_status,
       greatest(greatest(o.minimum_stock,o.reorder_point)-(o.on_hand-coalesce(r.reserved_qty,0)),0)::numeric(20,6) suggested_order_qty
from on_hand o left join reserved r on r.organization_id=o.organization_id and r.item_id=o.item_id;

create or replace view public.vat_transactions_v
with (security_invoker=true) as
select si.organization_id,si.invoice_date tax_date,'sales_invoice'::text source_type,si.id source_id,si.invoice_no document_no,si.customer_id contact_id,sil.tax_code_id,sil.line_net::numeric(20,4) taxable_amount,sil.tax_amount::numeric(20,4) tax_amount,'output'::text direction
from public.sales_invoices si join public.sales_invoice_lines sil on sil.invoice_id=si.id
where si.status in('posted','partially_paid','paid') and sil.tax_code_id is not null
union all
select cn.organization_id,cn.note_date,'sales_credit_note',cn.id,cn.note_no,cn.contact_id,cnl.tax_code_id,(-cnl.line_net)::numeric(20,4),(-cnl.tax_amount)::numeric(20,4),'output'
from public.credit_notes cn join public.credit_note_lines cnl on cnl.credit_note_id=cn.id
where cn.status='posted' and cn.note_type='sales' and cn.adjustment_kind='credit' and cnl.tax_code_id is not null
union all
select cn.organization_id,cn.note_date,'sales_debit_note',cn.id,cn.note_no,cn.contact_id,cnl.tax_code_id,cnl.line_net::numeric(20,4),cnl.tax_amount::numeric(20,4),'output'
from public.credit_notes cn join public.credit_note_lines cnl on cnl.credit_note_id=cn.id
where cn.status='posted' and cn.note_type='sales' and cn.adjustment_kind='debit' and cnl.tax_code_id is not null
union all
select pi.organization_id,pi.invoice_date,'purchase_invoice',pi.id,pi.invoice_no,pi.supplier_id,pil.tax_code_id,pil.line_net::numeric(20,4),pil.tax_amount::numeric(20,4),'input'
from public.purchase_invoices pi join public.purchase_invoice_lines pil on pil.invoice_id=pi.id
where pi.status in('posted','partially_paid','paid') and pil.tax_code_id is not null
union all
select cn.organization_id,cn.note_date,'purchase_credit_note',cn.id,cn.note_no,cn.contact_id,cnl.tax_code_id,(-cnl.line_net)::numeric(20,4),(-cnl.tax_amount)::numeric(20,4),'input'
from public.credit_notes cn join public.credit_note_lines cnl on cnl.credit_note_id=cn.id
where cn.status='posted' and cn.note_type='purchase' and cn.adjustment_kind='credit' and cnl.tax_code_id is not null;

grant select on public.inventory_availability_v, public.vat_transactions_v to authenticated;
