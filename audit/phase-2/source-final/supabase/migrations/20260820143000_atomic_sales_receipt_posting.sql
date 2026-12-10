create or replace function public.create_and_post_sales_receipt(
  p_organization_id uuid,
  p_branch_id uuid,
  p_invoice_id uuid,
  p_payment_no text,
  p_payment_date date,
  p_bank_account_id uuid,
  p_amount numeric,
  p_reference text default null,
  p_user_id uuid default null
) returns uuid
language plpgsql
set search_path to 'public','pg_temp'
as $function$
declare
  v_invoice sales_invoices%rowtype;
  v_outstanding numeric(20,4);
  v_payment_id uuid;
  v_entry_id uuid;
begin
  if p_payment_no is null or btrim(p_payment_no) = '' then raise exception 'Receipt number is required'; end if;
  if p_payment_date is null then raise exception 'Payment date is required'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'Payment amount must be positive'; end if;

  select * into v_invoice from sales_invoices
  where id=p_invoice_id and organization_id=p_organization_id for update;
  if not found then raise exception 'Sales invoice not found'; end if;
  if v_invoice.status not in ('posted','partially_paid') then
    raise exception 'Sales invoice cannot be collected from status %',v_invoice.status;
  end if;

  select outstanding_amount into v_outstanding from sales_invoice_balance_v
  where invoice_id=p_invoice_id and organization_id=p_organization_id;
  if v_outstanding is null or v_outstanding<=0 then raise exception 'Sales invoice has no outstanding balance'; end if;
  if p_amount>v_outstanding then raise exception 'Payment amount % exceeds outstanding balance %',p_amount,v_outstanding; end if;

  perform assert_same_organization_account(p_organization_id,p_bank_account_id);
  insert into payments(organization_id,branch_id,payment_no,payment_date,direction,contact_id,bank_or_cash_account_id,currency,exchange_rate,amount,status,reference)
  values(p_organization_id,p_branch_id,btrim(p_payment_no),p_payment_date,'inflow',v_invoice.customer_id,p_bank_account_id,v_invoice.currency,1,p_amount,'draft',nullif(btrim(coalesce(p_reference,'')),''))
  returning id into v_payment_id;

  insert into payment_allocations(payment_id,sales_invoice_id,allocated_amount)
  values(v_payment_id,p_invoice_id,p_amount);

  v_entry_id:=post_payment(v_payment_id,p_user_id);
  return v_payment_id;
end;
$function$;

revoke all on function public.create_and_post_sales_receipt(uuid,uuid,uuid,text,date,uuid,numeric,text,uuid) from anon;
grant execute on function public.create_and_post_sales_receipt(uuid,uuid,uuid,text,date,uuid,numeric,text,uuid) to authenticated;
