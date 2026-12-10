-- Production migration 20260926132513: mobile_sales_invoice_workspace_v201
-- Restores read access to child rows, adds atomic draft saving, and exposes a hardened mobile posting boundary.

drop policy if exists sales_invoice_lines_org_select on public.sales_invoice_lines;
create policy sales_invoice_lines_org_select on public.sales_invoice_lines for select to authenticated using (exists(select 1 from public.sales_invoices si where si.id=invoice_id and private.is_org_member(si.organization_id)));
drop policy if exists purchase_invoice_lines_org_select on public.purchase_invoice_lines;
create policy purchase_invoice_lines_org_select on public.purchase_invoice_lines for select to authenticated using (exists(select 1 from public.purchase_invoices pi where pi.id=invoice_id and private.is_org_member(pi.organization_id)));
drop policy if exists payment_allocations_org_select on public.payment_allocations;
create policy payment_allocations_org_select on public.payment_allocations for select to authenticated using (exists(select 1 from public.payments p where p.id=payment_id and private.is_org_member(p.organization_id)));

create or replace function public.save_sales_invoice_draft(p_invoice_id uuid,p_organization_id uuid,p_branch_id uuid,p_customer_id uuid,p_invoice_date date,p_due_date date,p_currency text,p_document_type text,p_lines jsonb)
returns jsonb language plpgsql security invoker set search_path='public','pg_temp' as $$
declare v_id uuid; v_line jsonb; v_no int:=0; v_item uuid; v_desc text; v_account uuid; v_qty numeric(20,6); v_price numeric(20,6); v_discount numeric(20,4); v_tax_id uuid; v_rate numeric(12,6); v_net numeric(20,4); v_tax numeric(20,4); v_total numeric(20,4); v_sub numeric(20,4):=0; v_tax_total numeric(20,4):=0; v_grand numeric(20,4):=0; v_default_revenue uuid;
begin
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 if not private.has_accounting_capability(p_organization_id,'sales.write') then raise exception 'Sales write capability required'; end if;
 if p_invoice_date is null then raise exception 'Invoice date is required'; end if;
 if p_document_type not in ('standard','simplified') then raise exception 'Invalid sales invoice document type'; end if;
 if jsonb_typeof(p_lines)<>'array' or jsonb_array_length(p_lines)=0 then raise exception 'Sales invoice requires at least one line'; end if;
 if coalesce(trim(p_currency),'')='' then raise exception 'Currency is required'; end if;
 if p_branch_id is not null and not exists(select 1 from public.branches where id=p_branch_id and organization_id=p_organization_id and is_active) then raise exception 'Invalid branch'; end if;
 if not exists(select 1 from public.contacts where id=p_customer_id and organization_id=p_organization_id and type in ('customer','both') and is_active) then raise exception 'Invalid customer'; end if;
 select default_sales_revenue_account_id into v_default_revenue from public.accounting_settings where organization_id=p_organization_id;
 if p_invoice_id is null then
  insert into public.sales_invoices(organization_id,branch_id,invoice_no,customer_id,invoice_date,due_date,currency,exchange_rate,status,subtotal,tax_total,grand_total,zatca_document_type)
  values(p_organization_id,p_branch_id,'DRAFT-'||replace(gen_random_uuid()::text,'-',''),p_customer_id,p_invoice_date,p_due_date,upper(left(trim(p_currency),3)),1,'draft',0,0,0,p_document_type) returning id into v_id;
 else
  select id into v_id from public.sales_invoices where id=p_invoice_id and organization_id=p_organization_id and status='draft' and journal_entry_id is null for update;
  if v_id is null then raise exception 'Editable draft not found'; end if;
  update public.sales_invoices set branch_id=p_branch_id,customer_id=p_customer_id,invoice_date=p_invoice_date,due_date=p_due_date,currency=upper(left(trim(p_currency),3)),zatca_document_type=p_document_type where id=v_id;
  delete from public.sales_invoice_lines where invoice_id=v_id;
 end if;
 for v_line in select value from jsonb_array_elements(p_lines) loop
  v_no:=v_no+1; v_item:=nullif(v_line->>'item_id','')::uuid; v_desc:=trim(coalesce(v_line->>'description','')); v_account:=nullif(v_line->>'revenue_account_id','')::uuid; v_qty:=coalesce((v_line->>'quantity')::numeric,0); v_price:=coalesce((v_line->>'unit_price')::numeric,0); v_discount:=coalesce((v_line->>'discount_amount')::numeric,0); v_tax_id:=nullif(v_line->>'tax_code_id','')::uuid;
  if v_item is not null then select coalesce(nullif(v_desc,''),coalesce(name_ar,name_en)),coalesce(v_account,revenue_account_id,v_default_revenue) into v_desc,v_account from public.items where id=v_item and organization_id=p_organization_id and is_active; if not found then raise exception 'Invalid item on line %',v_no; end if; else v_account:=coalesce(v_account,v_default_revenue); end if;
  if v_desc='' then raise exception 'Description required on line %',v_no; end if; if v_account is null then raise exception 'Revenue account required on line %',v_no; end if; perform public.assert_same_organization_account(p_organization_id,v_account);
  if v_qty<=0 or v_price<0 then raise exception 'Invalid quantity or price on line %',v_no; end if;
  if v_tax_id is null then v_rate:=0; else select rate into v_rate from public.tax_codes where id=v_tax_id and organization_id=p_organization_id and is_active; if not found then raise exception 'Invalid tax code on line %',v_no; end if; end if;
  v_discount:=least(greatest(v_discount,0),round(v_qty*v_price,4)); v_net:=round(v_qty*v_price-v_discount,4); v_tax:=round(v_net*coalesce(v_rate,0),4); v_total:=v_net+v_tax;
  insert into public.sales_invoice_lines(invoice_id,line_no,item_id,description,revenue_account_id,quantity,unit_price,discount_amount,tax_code_id,line_net,tax_amount,line_total) values(v_id,v_no,v_item,v_desc,v_account,v_qty,v_price,v_discount,v_tax_id,v_net,v_tax,v_total);
  v_sub:=v_sub+v_net; v_tax_total:=v_tax_total+v_tax; v_grand:=v_grand+v_total;
 end loop;
 update public.sales_invoices set subtotal=round(v_sub,4),tax_total=round(v_tax_total,4),grand_total=round(v_grand,4) where id=v_id;
 return jsonb_build_object('invoice_id',v_id,'status','draft','subtotal',round(v_sub,4),'tax_total',round(v_tax_total,4),'grand_total',round(v_grand,4));
end $$;
revoke execute on function public.save_sales_invoice_draft(uuid,uuid,uuid,uuid,date,date,text,text,jsonb) from public,anon;
grant execute on function public.save_sales_invoice_draft(uuid,uuid,uuid,uuid,date,date,text,text,jsonb) to authenticated;

create or replace function private.mobile_post_sales_invoice(p_invoice_id uuid) returns uuid language plpgsql security definer set search_path='' as $$
declare v_org uuid; v_user uuid;
begin
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 select organization_id into v_org from public.sales_invoices where id=p_invoice_id and status='draft' and journal_entry_id is null;
 if v_org is null then raise exception 'Editable draft not found'; end if;
 if not private.has_accounting_capability(v_org,'sales.write') then raise exception 'Sales write capability required'; end if;
 select id into v_user from public.app_users where auth_user_id=auth.uid() and is_active;
 if v_user is null then raise exception 'Canonical app user not found'; end if;
 return public.post_sales_invoice(p_invoice_id,v_user);
end $$;
revoke execute on function private.mobile_post_sales_invoice(uuid) from public,anon;
grant execute on function private.mobile_post_sales_invoice(uuid) to authenticated;
create or replace function public.mobile_post_sales_invoice(p_invoice_id uuid) returns uuid language sql security invoker set search_path='' as $$ select private.mobile_post_sales_invoice(p_invoice_id) $$;
revoke execute on function public.mobile_post_sales_invoice(uuid) from public,anon;
grant execute on function public.mobile_post_sales_invoice(uuid) to authenticated;
revoke execute on function public.post_sales_invoice(uuid,uuid) from public,anon,authenticated;
grant execute on function public.post_sales_invoice(uuid,uuid) to service_role;
