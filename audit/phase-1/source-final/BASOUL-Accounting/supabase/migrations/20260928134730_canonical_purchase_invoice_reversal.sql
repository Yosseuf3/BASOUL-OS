-- Canonical, atomic reversal for posted and wholly unpaid purchase invoices.
-- The reversal is a full purchase credit note, preserving VAT and inventory audit trails.

alter table public.purchase_invoices
  add column if not exists reversal_credit_note_id uuid references public.credit_notes(id),
  add column if not exists reversal_journal_entry_id uuid references public.journal_entries(id),
  add column if not exists reversed_at timestamptz,
  add column if not exists reversed_by uuid references public.app_users(id);

create unique index if not exists purchase_invoices_reversal_credit_note_uq on public.purchase_invoices(reversal_credit_note_id) where reversal_credit_note_id is not null;
create unique index if not exists purchase_invoices_reversal_journal_uq on public.purchase_invoices(reversal_journal_entry_id) where reversal_journal_entry_id is not null;

create or replace function public.prevent_posted_document_mutation()
returns trigger language plpgsql set search_path='public','pg_temp' as $$
declare v_new jsonb:=to_jsonb(new); v_old jsonb:=to_jsonb(old); v_note uuid; v_reversal uuid; v_actor uuid;
begin
  if tg_op='DELETE' and old.status in ('posted','paid','partially_paid') then raise exception 'Posted financial documents cannot be deleted'; end if;
  if tg_op='UPDATE' and old.status in ('posted','paid','partially_paid') then
    if tg_table_name='purchase_invoices' and old.status='posted' and new.status='posted' then
      v_note:=(v_new->>'reversal_credit_note_id')::uuid; v_reversal:=(v_new->>'reversal_journal_entry_id')::uuid; v_actor:=(v_new->>'reversed_by')::uuid;
      if v_note is not null and v_reversal is not null and v_actor is not null and v_new->>'reversed_at' is not null
         and (v_new-array['status','reversal_credit_note_id','reversal_journal_entry_id','reversed_at','reversed_by'])=(v_old-array['status','reversal_credit_note_id','reversal_journal_entry_id','reversed_at','reversed_by'])
         and exists(select 1 from public.credit_notes cn join public.journal_entries je on je.id=cn.journal_entry_id
           where cn.id=v_note and cn.organization_id=old.organization_id and cn.source_purchase_invoice_id=old.id
             and cn.note_type='purchase' and cn.adjustment_kind='credit' and cn.status='posted'
             and je.id=v_reversal and je.organization_id=old.organization_id and je.status='posted' and je.created_by=v_actor)
      then return new; end if;
    end if;
    if new.status in ('posted','partially_paid','paid') and (v_new-'status')=(v_old-'status') then return new; end if;
    raise exception 'Posted financial documents are immutable; use credit note/reversal';
  end if;
  return case when tg_op='DELETE' then old else new end;
end $$;

create or replace function private.reverse_purchase_invoice_authenticated_impl(p_invoice_id uuid,p_reversal_date date,p_reason text)
returns jsonb language plpgsql security definer set search_path='' set row_security=off as $$
declare
  v_invoice public.purchase_invoices%rowtype; v_user uuid; v_paid numeric(20,4); v_credited numeric(20,4); v_outstanding numeric(20,4);
  v_allocations bigint; v_debit numeric(20,4); v_credit numeric(20,4); v_note uuid; v_reversal uuid; v_note_no text;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if p_invoice_id is null or p_reversal_date is null then raise exception 'Invoice and reversal date are required'; end if;
  select * into v_invoice from public.purchase_invoices where id=p_invoice_id for update;
  if not found then raise exception 'Purchase invoice not found'; end if;
  if not private.has_accounting_capability(v_invoice.organization_id,'purchases.write') then raise exception 'Purchase write capability required'; end if;
  select id into v_user from public.app_users where auth_user_id=auth.uid() and is_active;
  if v_user is null then raise exception 'Canonical app user not found'; end if;
  if v_invoice.reversal_credit_note_id is not null then raise exception 'Purchase invoice is already reversed'; end if;
  if v_invoice.status<>'posted' then raise exception 'Only posted, unpaid purchase invoices can be reversed'; end if;
  if v_invoice.journal_entry_id is null then raise exception 'Source journal is missing'; end if;
  select count(*) into v_allocations from public.payment_allocations where purchase_invoice_id=p_invoice_id;
  if v_allocations<>0 then raise exception 'Purchase invoice with payment allocations cannot be reversed'; end if;
  select paid_amount,credited_amount,outstanding_amount into v_paid,v_credited,v_outstanding from public.purchase_invoice_balance_v
    where invoice_id=p_invoice_id and organization_id=v_invoice.organization_id;
  if v_paid is null or v_paid<>0 or v_credited<>0 or v_outstanding<>v_invoice.grand_total then raise exception 'Purchase invoice must be wholly unpaid and uncredited'; end if;
  perform 1 from public.journal_entries where id=v_invoice.journal_entry_id and organization_id=v_invoice.organization_id
    and source_type='purchase_invoice' and source_id=v_invoice.id and status='posted' for update;
  if not found then raise exception 'Valid posted source journal not found'; end if;
  select coalesce(sum(debit),0),coalesce(sum(credit),0) into v_debit,v_credit from public.journal_lines where journal_entry_id=v_invoice.journal_entry_id;
  if v_debit<=0 or v_debit<>v_credit then raise exception 'Source journal is not balanced'; end if;
  if exists(
    select 1 from public.purchase_invoice_lines pil
    left join public.accounts expense on expense.id=pil.expense_account_id
    left join public.items i on i.id=pil.item_id
    left join public.tax_codes tc on tc.id=pil.tax_code_id
    left join public.accounts tax_account on tax_account.id=tc.input_tax_account_id
    where pil.invoice_id=v_invoice.id and (
      expense.organization_id is distinct from v_invoice.organization_id
      or (pil.item_id is not null and i.organization_id is distinct from v_invoice.organization_id)
      or (pil.tax_code_id is not null and (tc.organization_id is distinct from v_invoice.organization_id or tax_account.organization_id is distinct from v_invoice.organization_id))
    )
  ) then raise exception 'Purchase invoice contains cross-organization accounting references'; end if;

  v_note_no:='PCR-'||v_invoice.invoice_no;
  insert into public.credit_notes(organization_id,branch_id,note_no,note_type,adjustment_kind,reason,contact_id,note_date,currency,exchange_rate,status,subtotal,tax_total,grand_total,source_purchase_invoice_id)
  values(v_invoice.organization_id,v_invoice.branch_id,v_note_no,'purchase','credit',coalesce(nullif(trim(p_reason),''),'Purchase invoice reversal '||v_invoice.invoice_no),
    v_invoice.supplier_id,p_reversal_date,v_invoice.currency,v_invoice.exchange_rate,'draft',v_invoice.subtotal,v_invoice.tax_total,v_invoice.grand_total,v_invoice.id)
  returning id into v_note;
  insert into public.credit_note_lines(credit_note_id,line_no,item_id,description,account_id,quantity,unit_price,discount_amount,tax_code_id,cost_center_id,project_id,line_net,tax_amount,line_total)
  select v_note,line_no,item_id,description,expense_account_id,quantity,unit_price,discount_amount,tax_code_id,cost_center_id,project_id,line_net,tax_amount,line_total
  from public.purchase_invoice_lines where invoice_id=v_invoice.id order by line_no;
  if not found then raise exception 'Purchase invoice has no lines'; end if;
  insert into public.credit_note_allocations(credit_note_id,purchase_invoice_id,allocated_amount) values(v_note,v_invoice.id,v_invoice.grand_total);
  v_reversal:=public.post_credit_note_core(v_note,v_user);
  update public.purchase_invoices set reversal_credit_note_id=v_note,reversal_journal_entry_id=v_reversal,reversed_at=now(),reversed_by=v_user where id=v_invoice.id;
  return jsonb_build_object('invoice_id',v_invoice.id,'status','reversed','credit_note_id',v_note,'source_journal_id',v_invoice.journal_entry_id,'reversal_journal_id',v_reversal);
end $$;

create or replace function public.reverse_purchase_invoice_authenticated(p_invoice_id uuid,p_reversal_date date default current_date,p_reason text default null)
returns jsonb language sql security invoker set search_path='' as $$ select private.reverse_purchase_invoice_authenticated_impl(p_invoice_id,p_reversal_date,p_reason) $$;

create or replace function private.post_credit_note_authenticated_impl(p_credit_note_id uuid)
returns uuid language plpgsql security definer set search_path='' set row_security=off as $$
declare v_note public.credit_notes%rowtype; v_user uuid; v_capability text;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select * into v_note from public.credit_notes where id=p_credit_note_id and status in ('draft','approved') for update;
  if not found then raise exception 'Editable credit note not found'; end if;
  v_capability:=case when v_note.note_type='sales' then 'sales.write' else 'purchases.write' end;
  if not private.has_accounting_capability(v_note.organization_id,v_capability) then raise exception 'Accounting write capability required'; end if;
  select id into v_user from public.app_users where auth_user_id=auth.uid() and is_active;
  if v_user is null then raise exception 'Canonical app user not found'; end if;
  return public.post_credit_note_core(v_note.id,v_user);
end $$;

create or replace function public.post_credit_note(p_credit_note_id uuid,p_user_id uuid default null)
returns uuid language sql security invoker set search_path='' as $$ select private.post_credit_note_authenticated_impl(p_credit_note_id) $$;

grant usage on schema private to authenticated;
revoke execute on function public.post_credit_note_core(uuid,uuid) from public,anon,authenticated;
grant execute on function public.post_credit_note_core(uuid,uuid) to service_role;
revoke execute on function private.post_credit_note_authenticated_impl(uuid) from public,anon;
grant execute on function private.post_credit_note_authenticated_impl(uuid) to authenticated;
revoke execute on function public.post_credit_note(uuid,uuid) from public,anon;
grant execute on function public.post_credit_note(uuid,uuid) to authenticated;
revoke execute on function private.reverse_purchase_invoice_authenticated_impl(uuid,date,text) from public,anon;
grant execute on function private.reverse_purchase_invoice_authenticated_impl(uuid,date,text) to authenticated;
revoke execute on function public.reverse_purchase_invoice_authenticated(uuid,date,text) from public,anon;
grant execute on function public.reverse_purchase_invoice_authenticated(uuid,date,text) to authenticated;
