-- Reconcile the Android 0.2 authenticated accounting boundary with production.
-- Shared public functions are SECURITY INVOKER. Privileged implementations stay
-- in the non-exposed private schema, validate auth.uid() and capability, and
-- derive the canonical app user server-side.

create or replace function private.post_sales_invoice_authenticated_impl(p_invoice_id uuid)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_org uuid; v_user uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select organization_id into v_org from public.sales_invoices
    where id=p_invoice_id and status='draft' and journal_entry_id is null;
  if v_org is null then raise exception 'Editable sales draft not found'; end if;
  if not private.has_accounting_capability(v_org,'sales.write') then raise exception 'Sales write capability required'; end if;
  select id into v_user from public.app_users where auth_user_id=auth.uid() and is_active;
  if v_user is null then raise exception 'Canonical app user not found'; end if;
  return public.post_sales_invoice(p_invoice_id,v_user);
end $$;

create or replace function private.post_purchase_invoice_authenticated_impl(p_invoice_id uuid)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_org uuid; v_user uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select organization_id into v_org from public.purchase_invoices
    where id=p_invoice_id and status='draft' and journal_entry_id is null;
  if v_org is null then raise exception 'Editable purchase draft not found'; end if;
  if not private.has_accounting_capability(v_org,'purchases.write') then raise exception 'Purchase write capability required'; end if;
  select id into v_user from public.app_users where auth_user_id=auth.uid() and is_active;
  if v_user is null then raise exception 'Canonical app user not found'; end if;
  return public.post_purchase_invoice(p_invoice_id,v_user);
end $$;

create or replace function private.post_payment_authenticated_impl(p_payment_id uuid)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_org uuid; v_user uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select organization_id into v_org from public.payments
    where id=p_payment_id and status='draft' and journal_entry_id is null;
  if v_org is null then raise exception 'Editable payment draft not found'; end if;
  if not private.has_accounting_capability(v_org,'payments.write') then raise exception 'Payment write capability required'; end if;
  select id into v_user from public.app_users where auth_user_id=auth.uid() and is_active;
  if v_user is null then raise exception 'Canonical app user not found'; end if;
  return public.post_payment(p_payment_id,v_user);
end $$;

create or replace function private.create_sales_receipt_authenticated_impl(
  p_organization_id uuid,p_branch_id uuid,p_invoice_id uuid,p_payment_no text,
  p_payment_date date,p_bank_account_id uuid,p_amount numeric,p_reference text
) returns uuid language plpgsql security definer set search_path='' as $$
declare v_user uuid;
begin
  if auth.uid() is null or not private.has_accounting_capability(p_organization_id,'payments.write') then
    raise exception 'Payment write capability required';
  end if;
  select id into v_user from public.app_users where auth_user_id=auth.uid() and is_active;
  if v_user is null then raise exception 'Canonical app user not found'; end if;
  return public.create_and_post_sales_receipt(
    p_organization_id,p_branch_id,p_invoice_id,p_payment_no,p_payment_date,
    p_bank_account_id,p_amount,p_reference,v_user
  );
end $$;

create or replace function private.create_supplier_payment_authenticated_impl(
  p_organization_id uuid,p_branch_id uuid,p_invoice_id uuid,p_payment_no text,
  p_payment_date date,p_bank_account_id uuid,p_amount numeric,p_reference text
) returns uuid language plpgsql security definer set search_path='' as $$
declare v_invoice public.purchase_invoices%rowtype; v_outstanding numeric(20,4); v_payment uuid; v_user uuid;
begin
  if auth.uid() is null or not private.has_accounting_capability(p_organization_id,'payments.write') then
    raise exception 'Payment write capability required';
  end if;
  if coalesce(trim(p_payment_no),'')='' or p_payment_date is null or p_amount is null or p_amount<=0 then
    raise exception 'Payment number, date and positive amount are required';
  end if;
  select * into v_invoice from public.purchase_invoices
    where id=p_invoice_id and organization_id=p_organization_id for update;
  if not found or v_invoice.status not in ('posted','partially_paid') then raise exception 'Purchase invoice is not payable'; end if;
  select outstanding_amount into v_outstanding from public.purchase_invoice_balance_v
    where invoice_id=p_invoice_id and organization_id=p_organization_id;
  if v_outstanding is null or p_amount>v_outstanding then raise exception 'Payment exceeds outstanding balance'; end if;
  perform public.assert_same_organization_account(p_organization_id,p_bank_account_id);
  select id into v_user from public.app_users where auth_user_id=auth.uid() and is_active;
  if v_user is null then raise exception 'Canonical app user not found'; end if;
  insert into public.payments(
    organization_id,branch_id,payment_no,payment_date,direction,contact_id,
    bank_or_cash_account_id,currency,exchange_rate,amount,status,reference,purpose
  ) values (
    p_organization_id,p_branch_id,trim(p_payment_no),p_payment_date,'outflow',v_invoice.supplier_id,
    p_bank_account_id,v_invoice.currency,1,p_amount,'draft',nullif(trim(coalesce(p_reference,'')),''),'supplier'
  ) returning id into v_payment;
  insert into public.payment_allocations(payment_id,purchase_invoice_id,allocated_amount)
    values(v_payment,p_invoice_id,p_amount);
  perform public.post_payment(v_payment,v_user);
  return v_payment;
end $$;

create or replace function private.create_sales_invoice_authenticated_impl(
  p_organization_id uuid,p_branch_id uuid,p_customer_id uuid,p_invoice_date date,
  p_due_date date,p_currency text,p_document_type text,p_lines jsonb
) returns jsonb language plpgsql security definer set search_path='' as $$
declare v_user uuid;
begin
  if auth.uid() is null or not private.has_accounting_capability(p_organization_id,'sales.write') then
    raise exception 'Sales write capability required';
  end if;
  select id into v_user from public.app_users where auth_user_id=auth.uid() and is_active;
  if v_user is null then raise exception 'Canonical app user not found'; end if;
  return public.create_and_post_sales_invoice(
    p_organization_id,p_branch_id,p_customer_id,p_invoice_date,p_due_date,
    p_currency,p_document_type,p_lines,v_user
  );
end $$;

create or replace function private.create_general_disbursement_authenticated_impl(
  p_organization_id uuid,p_branch_id uuid,p_payment_no text,p_payment_date date,
  p_bank_account_id uuid,p_purpose text,p_beneficiary_name text,p_reference text,p_lines jsonb
) returns uuid language plpgsql security definer set search_path='' as $$
declare v_user uuid;
begin
  if auth.uid() is null or not private.has_accounting_capability(p_organization_id,'payments.write') then
    raise exception 'Payment write capability required';
  end if;
  select id into v_user from public.app_users where auth_user_id=auth.uid() and is_active;
  if v_user is null then raise exception 'Canonical app user not found'; end if;
  return public.create_and_post_general_disbursement(
    p_organization_id,p_branch_id,p_payment_no,p_payment_date,p_bank_account_id,
    p_purpose,p_beneficiary_name,p_reference,p_lines,v_user
  );
end $$;

create or replace function public.post_sales_invoice_authenticated(p_invoice_id uuid)
returns uuid language sql security invoker set search_path='' as $$
  select private.post_sales_invoice_authenticated_impl(p_invoice_id)
$$;
create or replace function public.post_purchase_invoice_authenticated(p_invoice_id uuid)
returns uuid language sql security invoker set search_path='' as $$
  select private.post_purchase_invoice_authenticated_impl(p_invoice_id)
$$;
create or replace function public.post_payment_authenticated(p_payment_id uuid)
returns uuid language sql security invoker set search_path='' as $$
  select private.post_payment_authenticated_impl(p_payment_id)
$$;
create or replace function public.create_sales_receipt_authenticated(
  p_organization_id uuid,p_branch_id uuid,p_invoice_id uuid,p_payment_no text,
  p_payment_date date,p_bank_account_id uuid,p_amount numeric,p_reference text
) returns uuid language sql security invoker set search_path='' as $$
  select private.create_sales_receipt_authenticated_impl(p_organization_id,p_branch_id,p_invoice_id,p_payment_no,p_payment_date,p_bank_account_id,p_amount,p_reference)
$$;
create or replace function public.create_supplier_payment_authenticated(
  p_organization_id uuid,p_branch_id uuid,p_invoice_id uuid,p_payment_no text,
  p_payment_date date,p_bank_account_id uuid,p_amount numeric,p_reference text
) returns uuid language sql security invoker set search_path='' as $$
  select private.create_supplier_payment_authenticated_impl(p_organization_id,p_branch_id,p_invoice_id,p_payment_no,p_payment_date,p_bank_account_id,p_amount,p_reference)
$$;
create or replace function public.create_sales_invoice_authenticated(
  p_organization_id uuid,p_branch_id uuid,p_customer_id uuid,p_invoice_date date,
  p_due_date date,p_currency text,p_document_type text,p_lines jsonb
) returns jsonb language sql security invoker set search_path='' as $$
  select private.create_sales_invoice_authenticated_impl(p_organization_id,p_branch_id,p_customer_id,p_invoice_date,p_due_date,p_currency,p_document_type,p_lines)
$$;
create or replace function public.create_general_disbursement_authenticated(
  p_organization_id uuid,p_branch_id uuid,p_payment_no text,p_payment_date date,
  p_bank_account_id uuid,p_purpose text,p_beneficiary_name text,p_reference text,p_lines jsonb
) returns uuid language sql security invoker set search_path='' as $$
  select private.create_general_disbursement_authenticated_impl(p_organization_id,p_branch_id,p_payment_no,p_payment_date,p_bank_account_id,p_purpose,p_beneficiary_name,p_reference,p_lines)
$$;

-- Backward-compatible aliases for the already distributed Android 0.2 RC.
create or replace function public.mobile_post_sales_invoice(p_invoice_id uuid)
returns uuid language sql security invoker set search_path='' as $$
  select private.post_sales_invoice_authenticated_impl(p_invoice_id)
$$;
create or replace function public.mobile_post_purchase_invoice(p_invoice_id uuid)
returns uuid language sql security invoker set search_path='' as $$
  select private.post_purchase_invoice_authenticated_impl(p_invoice_id)
$$;
create or replace function public.mobile_create_sales_receipt(
  p_organization_id uuid,p_branch_id uuid,p_invoice_id uuid,p_payment_no text,
  p_payment_date date,p_bank_account_id uuid,p_amount numeric,p_reference text
) returns uuid language sql security invoker set search_path='' as $$
  select private.create_sales_receipt_authenticated_impl(p_organization_id,p_branch_id,p_invoice_id,p_payment_no,p_payment_date,p_bank_account_id,p_amount,p_reference)
$$;
create or replace function public.mobile_create_supplier_payment(
  p_organization_id uuid,p_branch_id uuid,p_invoice_id uuid,p_payment_no text,
  p_payment_date date,p_bank_account_id uuid,p_amount numeric,p_reference text
) returns uuid language sql security invoker set search_path='' as $$
  select private.create_supplier_payment_authenticated_impl(p_organization_id,p_branch_id,p_invoice_id,p_payment_no,p_payment_date,p_bank_account_id,p_amount,p_reference)
$$;

revoke execute on function public.post_sales_invoice(uuid,uuid),public.post_purchase_invoice(uuid,uuid),public.post_payment(uuid,uuid),public.create_and_post_sales_invoice(uuid,uuid,uuid,date,date,text,text,jsonb,uuid),public.create_and_post_sales_receipt(uuid,uuid,uuid,text,date,uuid,numeric,text,uuid),public.create_and_post_general_disbursement(uuid,uuid,text,date,uuid,text,text,text,jsonb,uuid) from public,anon,authenticated;
grant execute on function public.post_sales_invoice(uuid,uuid),public.post_purchase_invoice(uuid,uuid),public.post_payment(uuid,uuid),public.create_and_post_sales_invoice(uuid,uuid,uuid,date,date,text,text,jsonb,uuid),public.create_and_post_sales_receipt(uuid,uuid,uuid,text,date,uuid,numeric,text,uuid),public.create_and_post_general_disbursement(uuid,uuid,text,date,uuid,text,text,text,jsonb,uuid) to service_role;

grant usage on schema private to authenticated;
revoke execute on function private.post_sales_invoice_authenticated_impl(uuid),private.post_purchase_invoice_authenticated_impl(uuid),private.post_payment_authenticated_impl(uuid),private.create_sales_receipt_authenticated_impl(uuid,uuid,uuid,text,date,uuid,numeric,text),private.create_supplier_payment_authenticated_impl(uuid,uuid,uuid,text,date,uuid,numeric,text),private.create_sales_invoice_authenticated_impl(uuid,uuid,uuid,date,date,text,text,jsonb),private.create_general_disbursement_authenticated_impl(uuid,uuid,text,date,uuid,text,text,text,jsonb) from public,anon;
grant execute on function private.post_sales_invoice_authenticated_impl(uuid),private.post_purchase_invoice_authenticated_impl(uuid),private.post_payment_authenticated_impl(uuid),private.create_sales_receipt_authenticated_impl(uuid,uuid,uuid,text,date,uuid,numeric,text),private.create_supplier_payment_authenticated_impl(uuid,uuid,uuid,text,date,uuid,numeric,text),private.create_sales_invoice_authenticated_impl(uuid,uuid,uuid,date,date,text,text,jsonb),private.create_general_disbursement_authenticated_impl(uuid,uuid,text,date,uuid,text,text,text,jsonb) to authenticated;

revoke execute on function public.post_sales_invoice_authenticated(uuid),public.post_purchase_invoice_authenticated(uuid),public.post_payment_authenticated(uuid),public.create_sales_receipt_authenticated(uuid,uuid,uuid,text,date,uuid,numeric,text),public.create_supplier_payment_authenticated(uuid,uuid,uuid,text,date,uuid,numeric,text),public.create_sales_invoice_authenticated(uuid,uuid,uuid,date,date,text,text,jsonb),public.create_general_disbursement_authenticated(uuid,uuid,text,date,uuid,text,text,text,jsonb),public.mobile_post_sales_invoice(uuid),public.mobile_post_purchase_invoice(uuid),public.mobile_create_sales_receipt(uuid,uuid,uuid,text,date,uuid,numeric,text),public.mobile_create_supplier_payment(uuid,uuid,uuid,text,date,uuid,numeric,text) from public,anon;
grant execute on function public.post_sales_invoice_authenticated(uuid),public.post_purchase_invoice_authenticated(uuid),public.post_payment_authenticated(uuid),public.create_sales_receipt_authenticated(uuid,uuid,uuid,text,date,uuid,numeric,text),public.create_supplier_payment_authenticated(uuid,uuid,uuid,text,date,uuid,numeric,text),public.create_sales_invoice_authenticated(uuid,uuid,uuid,date,date,text,text,jsonb),public.create_general_disbursement_authenticated(uuid,uuid,text,date,uuid,text,text,text,jsonb),public.mobile_post_sales_invoice(uuid),public.mobile_post_purchase_invoice(uuid),public.mobile_create_sales_receipt(uuid,uuid,uuid,text,date,uuid,numeric,text),public.mobile_create_supplier_payment(uuid,uuid,uuid,text,date,uuid,numeric,text) to authenticated;
