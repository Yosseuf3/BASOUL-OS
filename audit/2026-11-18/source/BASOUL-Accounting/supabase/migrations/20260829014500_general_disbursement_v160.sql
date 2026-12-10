-- BASOUL Accounting v1.6
-- General disbursement vouchers. Additive only; preserves supplier-payment posting.

alter table public.payments
  add column if not exists purpose text,
  add column if not exists beneficiary_name text;

do $$ begin
  if not exists (
    select 1 from pg_constraint where conname='payments_purpose_check'
  ) then
    alter table public.payments add constraint payments_purpose_check
      check (purpose is null or purpose in ('supplier','operating','payroll','marketing','other'));
  end if;
end $$;

create table if not exists public.payment_lines (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments(id) on delete cascade,
  line_no integer not null check (line_no > 0),
  account_id uuid not null references public.accounts(id),
  amount numeric(20,4) not null check (amount > 0),
  description text,
  cost_center_id uuid references public.cost_centers(id),
  project_id uuid references public.projects(id),
  unique(payment_id,line_no)
);

create index if not exists payment_lines_payment_id_idx on public.payment_lines(payment_id);
create index if not exists payment_lines_account_id_idx on public.payment_lines(account_id);
create index if not exists payment_lines_cost_center_id_idx on public.payment_lines(cost_center_id) where cost_center_id is not null;
create index if not exists payment_lines_project_id_idx on public.payment_lines(project_id) where project_id is not null;

alter table public.payment_lines enable row level security;

drop policy if exists payment_lines_select_member on public.payment_lines;
create policy payment_lines_select_member on public.payment_lines for select to authenticated
using (exists (
  select 1 from public.payments p
  join public.organization_users ou on ou.organization_id=p.organization_id and ou.is_active
  join public.app_users au on au.id=ou.user_id and au.is_active
  where p.id=payment_lines.payment_id and au.auth_user_id=(select auth.uid())
));

-- Mutations are intentionally RPC-only.
revoke all on public.payment_lines from anon, authenticated;
grant select on public.payment_lines to authenticated;

create or replace function public.create_and_post_general_disbursement(
  p_organization_id uuid,
  p_branch_id uuid,
  p_payment_no text,
  p_payment_date date,
  p_bank_account_id uuid,
  p_purpose text,
  p_beneficiary_name text,
  p_reference text,
  p_lines jsonb,
  p_user_id uuid default null
) returns uuid
language plpgsql
security definer
set search_path to 'public','pg_temp'
as $function$
declare
  v_auth_user uuid:=auth.uid();
  v_app_user uuid;
  v_period_id uuid;
  v_payment_id uuid;
  v_entry_id uuid;
  v_entry_no bigint;
  v_currency char(3);
  v_total numeric(20,4):=0;
  v_line jsonb;
  v_account public.accounts%rowtype;
  v_line_no integer:=0;
  v_amount numeric(20,4);
  v_cost_center uuid;
  v_project uuid;
begin
  if v_auth_user is null then raise exception 'Authentication required'; end if;
  select id into v_app_user from public.app_users where auth_user_id=v_auth_user and is_active=true;
  if v_app_user is null then raise exception 'Application user not found'; end if;
  if p_user_id is not null and p_user_id<>v_app_user then raise exception 'Posting user mismatch'; end if;

  if not private.can_account_org(p_organization_id) then
    raise exception 'Not authorized to create disbursements';
  end if;

  if not exists (
    select 1 from public.branches b
    where b.id=p_branch_id and b.organization_id=p_organization_id and b.is_active
  ) then raise exception 'Branch must be active and belong to the organization'; end if;

  if p_payment_no is null or btrim(p_payment_no)='' then raise exception 'Voucher number is required'; end if;
  if p_payment_date is null then raise exception 'Voucher date is required'; end if;
  if p_purpose not in ('operating','payroll','marketing','other') then raise exception 'Invalid general disbursement purpose'; end if;
  if p_lines is null or jsonb_typeof(p_lines)<>'array' or jsonb_array_length(p_lines)=0 then raise exception 'At least one posting line is required'; end if;

  select base_currency into v_currency from public.organizations where id=p_organization_id;
  if v_currency is null then raise exception 'Organization not found'; end if;

  select * into v_account from public.accounts
  where id=p_bank_account_id and organization_id=p_organization_id and is_active=true
    and type='asset' and coalesce(account_class,'') in ('cash','banks')
    and allow_manual_posting=true and coalesce(is_control_account,false)=false;
  if not found then raise exception 'A posting cash/bank account from the same organization is required'; end if;

  select fp.id into v_period_id
  from public.fiscal_periods fp
  join public.fiscal_years fy on fy.id=fp.fiscal_year_id
  where fy.organization_id=p_organization_id and fp.status='open'
    and p_payment_date between fp.starts_on and fp.ends_on
  order by fp.starts_on desc limit 1;
  if v_period_id is null then raise exception 'No open fiscal period for voucher date'; end if;

  for v_line in select value from jsonb_array_elements(p_lines) loop
    v_line_no:=v_line_no+1;
    v_amount:=coalesce((v_line->>'amount')::numeric,0);
    if v_amount<=0 then raise exception 'Disbursement line amount must be positive'; end if;
    select * into v_account from public.accounts
      where id=(v_line->>'account_id')::uuid and organization_id=p_organization_id and is_active=true
        and allow_manual_posting=true and coalesce(is_control_account,false)=false
        and type in ('asset','liability','equity','expense');
    if not found then raise exception 'Invalid debit posting account on line %',v_line_no; end if;
    if v_account.id=p_bank_account_id then raise exception 'Debit account cannot equal the cash/bank account'; end if;
    v_total:=v_total+v_amount;
  end loop;

  insert into public.payments(
    organization_id,branch_id,payment_no,payment_date,direction,contact_id,
    bank_or_cash_account_id,currency,exchange_rate,amount,status,reference,purpose,beneficiary_name
  ) values(
    p_organization_id,p_branch_id,btrim(p_payment_no),p_payment_date,'outflow',null,
    p_bank_account_id,v_currency,1,v_total,'draft',nullif(btrim(coalesce(p_reference,'')),''),p_purpose,
    nullif(btrim(coalesce(p_beneficiary_name,'')),'')
  ) returning id into v_payment_id;

  v_line_no:=0;
  for v_line in select value from jsonb_array_elements(p_lines) loop
    v_line_no:=v_line_no+1;
    v_amount:=(v_line->>'amount')::numeric;
    v_cost_center:=nullif(v_line->>'cost_center_id','')::uuid;
    v_project:=nullif(v_line->>'project_id','')::uuid;
    if v_cost_center is not null and not exists(select 1 from public.cost_centers where id=v_cost_center and organization_id=p_organization_id and is_active) then raise exception 'Invalid cost center'; end if;
    if v_project is not null and not exists(select 1 from public.projects where id=v_project and organization_id=p_organization_id and is_active) then raise exception 'Invalid project'; end if;
    insert into public.payment_lines(payment_id,line_no,account_id,amount,description,cost_center_id,project_id)
    values(v_payment_id,v_line_no,(v_line->>'account_id')::uuid,v_amount,nullif(btrim(coalesce(v_line->>'description','')),''),v_cost_center,v_project);
  end loop;

  v_entry_no:=public.next_journal_number(p_organization_id);

  insert into public.journal_entries(
    organization_id,branch_id,fiscal_period_id,entry_no,entry_date,reference,description,
    source_type,source_id,currency,exchange_rate,status,created_by
  ) values(
    p_organization_id,p_branch_id,v_period_id,v_entry_no,p_payment_date,btrim(p_payment_no),
    'Disbursement voucher '||btrim(p_payment_no),'disbursement_voucher',v_payment_id,v_currency,1,'draft',v_app_user
  ) returning id into v_entry_id;

  v_line_no:=0;
  for v_line in select value from jsonb_array_elements(p_lines) loop
    v_line_no:=v_line_no+1;
    v_amount:=(v_line->>'amount')::numeric;
    insert into public.journal_lines(
      journal_entry_id,line_no,account_id,description,debit,credit,debit_base,credit_base,cost_center_id,project_id
    ) values(
      v_entry_id,v_line_no,(v_line->>'account_id')::uuid,nullif(btrim(coalesce(v_line->>'description','')),''),
      v_amount,0,v_amount,0,nullif(v_line->>'cost_center_id','')::uuid,nullif(v_line->>'project_id','')::uuid
    );
  end loop;
  insert into public.journal_lines(journal_entry_id,line_no,account_id,description,debit,credit,debit_base,credit_base)
  values(v_entry_id,v_line_no+1,p_bank_account_id,'Disbursement voucher '||btrim(p_payment_no),0,v_total,0,v_total);

  update public.journal_entries set status='posted',posted_at=now(),posted_by=v_app_user where id=v_entry_id;
  update public.payments set status='posted',journal_entry_id=v_entry_id where id=v_payment_id;
  return v_payment_id;
end;
$function$;

revoke all on function public.create_and_post_general_disbursement(uuid,uuid,text,date,uuid,text,text,text,jsonb,uuid) from public,anon;
grant execute on function public.create_and_post_general_disbursement(uuid,uuid,text,date,uuid,text,text,text,jsonb,uuid) to authenticated,service_role;
