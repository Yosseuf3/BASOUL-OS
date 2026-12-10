-- Fixes discovered by destructive-safe accounting regression tests.

create or replace function public.assert_sales_credit_note_within_source(p_note_id uuid)
returns void language plpgsql set search_path to 'public','pg_temp' as $function$
declare v_note public.credit_notes%rowtype; v_source public.sales_invoices%rowtype; v_prior_total numeric(20,4); v_line record; v_sold_qty numeric(20,6); v_prior_qty numeric(20,6);
begin
  select * into v_note from public.credit_notes where id=p_note_id;
  if not found or v_note.note_type<>'sales' or v_note.adjustment_kind<>'credit' then return; end if;
  if v_note.source_sales_invoice_id is null then raise exception 'Sales credit note must reference the original invoice'; end if;
  select * into v_source from public.sales_invoices where id=v_note.source_sales_invoice_id and organization_id=v_note.organization_id;
  if not found then raise exception 'Source sales invoice not found'; end if;
  if v_note.contact_id is distinct from v_source.customer_id then raise exception 'Sales credit note customer must match source invoice'; end if;
  select coalesce(sum(grand_total),0) into v_prior_total from public.credit_notes where organization_id=v_note.organization_id and note_type='sales' and adjustment_kind='credit' and source_sales_invoice_id=v_note.source_sales_invoice_id and status='posted' and id<>v_note.id;
  if v_prior_total+v_note.grand_total>v_source.grand_total+0.0001 then raise exception 'Sales credit notes exceed source invoice total'; end if;
  for v_line in select * from public.credit_note_lines where credit_note_id=v_note.id loop
    if v_line.item_id is not null then
      select coalesce(sum(quantity),0) into v_sold_qty from public.sales_invoice_lines where invoice_id=v_note.source_sales_invoice_id and item_id=v_line.item_id;
      select coalesce(sum(cnl.quantity),0) into v_prior_qty from public.credit_note_lines cnl join public.credit_notes cn on cn.id=cnl.credit_note_id where cn.source_sales_invoice_id=v_note.source_sales_invoice_id and cn.note_type='sales' and cn.adjustment_kind='credit' and cn.status='posted' and cn.id<>v_note.id and cnl.item_id=v_line.item_id;
    else
      select coalesce(sum(quantity),0) into v_sold_qty from public.sales_invoice_lines where invoice_id=v_note.source_sales_invoice_id and item_id is null and revenue_account_id=v_line.account_id;
      select coalesce(sum(cnl.quantity),0) into v_prior_qty from public.credit_note_lines cnl join public.credit_notes cn on cn.id=cnl.credit_note_id where cn.source_sales_invoice_id=v_note.source_sales_invoice_id and cn.note_type='sales' and cn.adjustment_kind='credit' and cn.status='posted' and cn.id<>v_note.id and cnl.item_id is null and cnl.account_id=v_line.account_id;
    end if;
    if v_prior_qty+v_line.quantity>v_sold_qty+0.000001 then raise exception 'Returned quantity exceeds quantity sold'; end if;
  end loop;
end;$function$;

create or replace function public.zatca_prepare_journal_source()
returns trigger language plpgsql security definer set search_path to 'public','pg_temp' as $function$
declare v_no text; v_enabled boolean:=false; v_kind text; v_note_type text;
begin
  if new.source_type='sales_invoice' and new.source_id is not null then
    select coalesce(o.zatca_phase1_enabled,false) into v_enabled from public.sales_invoices si join public.organizations o on o.id=si.organization_id where si.id=new.source_id;
    if v_enabled then perform public.zatca_assert_sales_invoice_ready(new.source_id); perform public.zatca_prepare_sales_invoice(new.source_id,new.created_by); select invoice_no into v_no from public.sales_invoices where id=new.source_id; new.reference:=v_no; new.description:='Sales invoice '||v_no; end if;
  elsif new.source_type='credit_note' and new.source_id is not null then
    select coalesce(o.zatca_phase1_enabled,false),cn.adjustment_kind,cn.note_type into v_enabled,v_kind,v_note_type from public.credit_notes cn join public.organizations o on o.id=cn.organization_id where cn.id=new.source_id;
    if v_note_type='sales' then
      perform public.assert_sales_credit_note_within_source(new.source_id);
      if v_enabled then perform public.zatca_assert_sales_adjustment_note_ready(new.source_id); perform public.zatca_prepare_sales_credit_note(new.source_id,new.created_by); select note_no into v_no from public.credit_notes where id=new.source_id; if v_no is not null then new.reference:=v_no; new.description:=case when v_kind='debit' then 'Debit note ' else 'Credit note ' end||v_no; end if; end if;
    end if;
  end if;
  return new;
end;$function$;

create or replace function public.process_purchase_credit_note_inventory()
returns trigger language plpgsql set search_path to 'public','pg_temp' as $function$
declare v_line record; v_location_id uuid; v_purchased_qty numeric(20,6); v_prior_return_qty numeric(20,6); v_unit_cost numeric(20,6);
begin
  if not (new.note_type='purchase' and new.adjustment_kind='credit' and new.status='posted' and old.status is distinct from 'posted') then return new; end if;
  if new.source_purchase_invoice_id is null then return new; end if;
  for v_line in select cnl.*,i.track_inventory,i.inventory_account_id from public.credit_note_lines cnl left join public.items i on i.id=cnl.item_id where cnl.credit_note_id=new.id loop
    if coalesce(v_line.track_inventory,false) then
      if v_line.inventory_account_id is null or v_line.account_id<>v_line.inventory_account_id then raise exception 'Inventory purchase return line must post to the item inventory account'; end if;
      select coalesce(sum(quantity),0) into v_purchased_qty from public.purchase_invoice_lines where invoice_id=new.source_purchase_invoice_id and item_id=v_line.item_id;
      select coalesce(sum(cnl2.quantity),0) into v_prior_return_qty from public.credit_note_lines cnl2 join public.credit_notes cn2 on cn2.id=cnl2.credit_note_id where cn2.source_purchase_invoice_id=new.source_purchase_invoice_id and cn2.note_type='purchase' and cn2.adjustment_kind='credit' and cn2.status='posted' and cn2.id<>new.id and cnl2.item_id=v_line.item_id;
      if v_prior_return_qty+v_line.quantity>v_purchased_qty+0.000001 then raise exception 'Returned purchase quantity exceeds quantity purchased'; end if;
      select coalesce(sum(abs(m.quantity)*m.unit_cost)/nullif(sum(abs(m.quantity)),0),0) into v_unit_cost from public.inventory_movements m join public.purchase_invoice_lines pil on pil.id=m.source_id where m.source_type='purchase_invoice_line' and pil.invoice_id=new.source_purchase_invoice_id and pil.item_id=v_line.item_id;
      if v_unit_cost<=0 then raise exception 'Original purchase inventory cost not found'; end if;
      v_location_id:=public.ensure_default_inventory_location(new.organization_id,new.branch_id);
      if not exists(select 1 from public.inventory_movements where source_type='purchase_credit_note_line' and source_id=v_line.id) then insert into public.inventory_movements(organization_id,item_id,location_id,movement_date,quantity,unit_cost,source_type,source_id,reference,created_by) values(new.organization_id,v_line.item_id,v_location_id,new.note_date,-v_line.quantity,v_unit_cost,'purchase_credit_note_line',v_line.id,new.note_no,null); end if;
    end if;
  end loop;
  return new;
end;$function$;

drop trigger if exists trg_purchase_credit_note_inventory on public.credit_notes;
create trigger trg_purchase_credit_note_inventory before update of status on public.credit_notes for each row execute function public.process_purchase_credit_note_inventory();

revoke all on function public.create_and_post_sales_invoice(uuid,uuid,uuid,date,date,text,text,jsonb,uuid) from public;
revoke all on function public.create_and_post_sales_invoice(uuid,uuid,uuid,date,date,text,text,jsonb,uuid) from anon;
grant execute on function public.create_and_post_sales_invoice(uuid,uuid,uuid,date,date,text,text,jsonb,uuid) to authenticated,service_role;
revoke all on function public.create_and_post_sales_receipt(uuid,uuid,uuid,text,date,uuid,numeric,text,uuid) from public;
revoke all on function public.create_and_post_sales_receipt(uuid,uuid,uuid,text,date,uuid,numeric,text,uuid) from anon;
grant execute on function public.create_and_post_sales_receipt(uuid,uuid,uuid,text,date,uuid,numeric,text,uuid) to authenticated,service_role;
