create or replace function private.create_organization_with_owner(
  p_legal_name text,
  p_display_name text,
  p_base_currency character default 'SAR'::bpchar,
  p_tax_number text default null::text,
  p_timezone text default 'Asia/Riyadh'::text
)
returns uuid
language plpgsql
security definer
set search_path to 'public','auth','pg_temp'
as $function$
declare
  v_user_id uuid;
  v_org_id uuid;
  v_branch_id uuid;
  v_owner_role_id uuid;
  v_year_id uuid;
  v_year int := extract(year from current_date)::int;
  v_month int;
  v_start date;
  v_end date;
  v_ar uuid;
  v_ap uuid;
  v_revenue uuid;
  v_expense uuid;
  v_cash uuid;
  v_retained uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required';
  end if;

  select id into v_user_id
  from public.app_users
  where auth_user_id = (select auth.uid())
    and is_active = true
  limit 1;

  if v_user_id is null then
    raise exception 'Application user profile not found';
  end if;

  if nullif(btrim(p_legal_name),'') is null or nullif(btrim(p_display_name),'') is null then
    raise exception 'Legal name and display name are required';
  end if;

  if not exists (select 1 from public.currencies where code = p_base_currency) then
    raise exception 'Unsupported base currency %', p_base_currency;
  end if;

  insert into public.organizations(legal_name, display_name, tax_number, base_currency, timezone)
  values (btrim(p_legal_name), btrim(p_display_name), nullif(btrim(p_tax_number),''), p_base_currency, p_timezone)
  returning id into v_org_id;

  insert into public.branches(organization_id, code, name)
  values (v_org_id, 'HQ', 'Head Office')
  returning id into v_branch_id;

  insert into public.organization_users(organization_id, user_id, default_branch_id, is_active)
  values (v_org_id, v_user_id, v_branch_id, true);

  insert into public.roles(organization_id, code, name, is_system)
  values (v_org_id, 'owner', 'Owner', true)
  returning id into v_owner_role_id;

  insert into public.roles(organization_id, code, name, is_system) values
    (v_org_id, 'admin', 'Administrator', true),
    (v_org_id, 'accountant', 'Accountant', true),
    (v_org_id, 'viewer', 'Viewer', true);

  insert into public.user_roles(organization_id, user_id, role_id)
  values (v_org_id, v_user_id, v_owner_role_id);

  -- Provision the canonical tenant boundary in the same transaction as the
  -- legacy organization/user/role records. RLS for organizations and all
  -- canonical accounting access depends on this row immediately after
  -- onboarding completes.
  insert into public.organization_memberships(user_id, organization_id, role, status)
  values ((select auth.uid()), v_org_id, 'owner', 'active')
  on conflict (user_id, organization_id) do update
  set role = excluded.role,
      status = excluded.status,
      updated_at = now();

  v_start := make_date(v_year,1,1);
  v_end := make_date(v_year,12,31);

  insert into public.fiscal_years(organization_id, name, starts_on, ends_on)
  values (v_org_id, 'FY' || v_year::text, v_start, v_end)
  returning id into v_year_id;

  for v_month in 1..12 loop
    insert into public.fiscal_periods(fiscal_year_id, period_no, name, starts_on, ends_on)
    values (
      v_year_id,
      v_month,
      to_char(make_date(v_year,v_month,1),'FMMonth YYYY'),
      make_date(v_year,v_month,1),
      (make_date(v_year,v_month,1) + interval '1 month - 1 day')::date
    );
  end loop;

  insert into public.accounts(organization_id, code, name_ar, name_en, type, normal_balance)
  values (v_org_id,'1000','النقد والبنوك','Cash and Bank','asset','debit')
  returning id into v_cash;

  insert into public.accounts(organization_id, code, name_ar, name_en, type, normal_balance, is_control_account, allow_manual_posting)
  values (v_org_id,'1100','الذمم المدينة','Accounts Receivable','asset','debit',true,false)
  returning id into v_ar;

  insert into public.accounts(organization_id, code, name_ar, name_en, type, normal_balance, is_control_account, allow_manual_posting)
  values (v_org_id,'1200','ضريبة القيمة المضافة المدخلة','VAT Input','asset','debit',true,false);

  insert into public.accounts(organization_id, code, name_ar, name_en, type, normal_balance, is_control_account, allow_manual_posting)
  values (v_org_id,'2100','الذمم الدائنة','Accounts Payable','liability','credit',true,false)
  returning id into v_ap;

  insert into public.accounts(organization_id, code, name_ar, name_en, type, normal_balance, is_control_account, allow_manual_posting)
  values (v_org_id,'2200','ضريبة القيمة المضافة المخرجة','VAT Output','liability','credit',true,false);

  insert into public.accounts(organization_id, code, name_ar, name_en, type, normal_balance)
  values (v_org_id,'3000','حقوق الملكية','Owner Equity','equity','credit');

  insert into public.accounts(organization_id, code, name_ar, name_en, type, normal_balance)
  values (v_org_id,'3200','الأرباح المبقاة','Retained Earnings','equity','credit')
  returning id into v_retained;

  insert into public.accounts(organization_id, code, name_ar, name_en, type, normal_balance)
  values (v_org_id,'4000','إيرادات المبيعات والخدمات','Sales and Service Revenue','revenue','credit')
  returning id into v_revenue;

  insert into public.accounts(organization_id, code, name_ar, name_en, type, normal_balance)
  values (v_org_id,'5000','المصروفات التشغيلية','Operating Expenses','expense','debit')
  returning id into v_expense;

  insert into public.accounting_settings(
    organization_id,
    default_receivable_account_id,
    default_payable_account_id,
    default_sales_revenue_account_id,
    default_purchase_expense_account_id,
    default_cash_account_id,
    retained_earnings_account_id
  ) values (v_org_id, v_ar, v_ap, v_revenue, v_expense, v_cash, v_retained);

  return v_org_id;
end;
$function$;
