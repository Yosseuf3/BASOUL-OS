-- BASOUL Accounting v1.5 — professional chart-of-accounts hierarchy
-- Additive and re-runnable: existing account IDs/codes and ledger postings are preserved.

alter table public.accounts
  add column if not exists parent_account_id uuid null,
  add column if not exists account_class text null;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.accounts'::regclass
      and conname = 'accounts_parent_account_id_fkey'
  ) then
    alter table public.accounts
      add constraint accounts_parent_account_id_fkey
      foreign key (parent_account_id) references public.accounts(id) on delete restrict;
  end if;
end $$;

create index if not exists accounts_parent_account_id_idx on public.accounts(parent_account_id);
create index if not exists accounts_org_class_idx on public.accounts(organization_id, account_class);

alter table public.accounts drop constraint if exists accounts_account_class_check;

-- Normalize values from an earlier preview of this migration, if it was rehearsed.
-- Combined/legacy values move to the safest broader approved class.
update public.accounts set account_class = case account_class
  when 'cash_banks' then 'current_assets'
  when 'other_current_assets' then 'current_assets'
  when 'other_liabilities' then 'liabilities'
  when 'general_admin_expense' then 'admin_expense'
  else account_class end
where account_class in ('cash_banks','other_current_assets','other_liabilities','general_admin_expense');

alter table public.accounts add constraint accounts_account_class_check check (
  account_class is null or account_class in (
    'fixed_assets','current_assets','cash','banks','receivables',
    'liabilities','payables','capital','partner_current','reserves','other_equity',
    'revenue','operating_expense','admin_expense','marketing_expense','other_expense'
  )
);

-- Conservative initial classification. Detailed classes require a strong name/code signal;
-- otherwise the account remains in the broader class for its accounting type.
update public.accounts set account_class = case
  when type='asset' and (code='1100' or lower(coalesce(name_en,'')) ~ '(accounts? receivable|trade receivable|customer receivable)' or coalesce(name_ar,'') ~ '(ذمم.*مدينة|حسابات.*عملاء)') then 'receivables'
  when type='asset' and (lower(coalesce(name_en,'')) ~ '(bank account|current account.*bank|savings account)' or coalesce(name_ar,'') ~ '(حساب.*بنك|حساب.*مصرف)') then 'banks'
  when type='asset' and (code='1000' or lower(coalesce(name_en,'')) ~ '(cash on hand|petty cash|cash account)' or coalesce(name_ar,'') ~ '(نقد.*صندوق|الصندوق|عهدة نقدية)') then 'cash'
  when type='asset' and (lower(coalesce(name_en,'')) ~ '(fixed asset|equipment|vehicle|building|furniture)' or coalesce(name_ar,'') ~ '(أصول.*ثابت|اصل.*ثابت|أصل.*ثابت|معدات|سيارات|مباني|أثاث|اثاث)') then 'fixed_assets'
  when type='asset' then 'current_assets'
  when type='liability' and (code='2100' or lower(coalesce(name_en,'')) ~ '(accounts? payable|trade payable|supplier payable)' or coalesce(name_ar,'') ~ '(ذمم.*دائنة|حسابات.*مورد)') then 'payables'
  when type='liability' then 'liabilities'
  when type='equity' and (lower(coalesce(name_en,'')) ~ '(partner current|partner drawing)' or coalesce(name_ar,'') ~ '(جاري.*شريك|جاري الشركاء)') then 'partner_current'
  when type='equity' and (lower(coalesce(name_en,'')) ~ 'reserve' or coalesce(name_ar,'') ~ 'احتياط') then 'reserves'
  when type='equity' and (lower(coalesce(name_en,'')) ~ 'capital' or coalesce(name_ar,'') ~ '(رأس المال|راس المال)') then 'capital'
  when type='equity' then 'other_equity'
  when type='revenue' then 'revenue'
  when type='expense' and (lower(coalesce(name_en,'')) ~ '(marketing|advert|promotion|campaign)' or coalesce(name_ar,'') ~ '(تسويق|دعاية|إعلان|اعلان|ترويج)') then 'marketing_expense'
  when type='expense' and (lower(coalesce(name_en,'')) ~ '(direct operating|cost of sales|cost of goods|operating expense)' or coalesce(name_ar,'') ~ '(تكلفة.*مبيعات|تكلفة.*بضاعة|مصروفات.*تشغيل)') then 'operating_expense'
  when type='expense' then 'admin_expense'
  else account_class end
where account_class is null;

create or replace function public.validate_account_hierarchy()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
declare
  p record;
  expected_type text;
  expected_balance text;
begin
  if new.account_class is not null then
    expected_type := case
      when new.account_class in ('fixed_assets','current_assets','cash','banks','receivables') then 'asset'
      when new.account_class in ('liabilities','payables') then 'liability'
      when new.account_class in ('capital','partner_current','reserves','other_equity') then 'equity'
      when new.account_class = 'revenue' then 'revenue'
      else 'expense'
    end;
    expected_balance := case when expected_type in ('asset','expense') then 'debit' else 'credit' end;
    new.type := expected_type;
    new.normal_balance := expected_balance;
  end if;

  if coalesce(new.is_control_account,false) then
    new.allow_manual_posting := false;
  elsif tg_op = 'UPDATE' and old.is_control_account and exists (
    select 1 from public.accounts c where c.parent_account_id = new.id
  ) then
    raise exception 'An account with children must remain a control account';
  end if;

  if new.parent_account_id is null then return new; end if;
  if new.parent_account_id = new.id then raise exception 'An account cannot be its own parent'; end if;

  select id, organization_id, type, account_class, is_control_account
    into p from public.accounts where id = new.parent_account_id;
  if not found or p.organization_id <> new.organization_id then
    raise exception 'Parent account must belong to the same organization';
  end if;
  if not coalesce(p.is_control_account,false) then
    raise exception 'Parent account must be a control account';
  end if;
  if p.type <> new.type or p.account_class is distinct from new.account_class then
    raise exception 'Parent account must have the same accounting type and class';
  end if;
  if exists (
    with recursive ancestors(id,parent_account_id) as (
      select a.id,a.parent_account_id from public.accounts a where a.id=new.parent_account_id
      union
      select a.id,a.parent_account_id from public.accounts a join ancestors x on a.id=x.parent_account_id
    )
    select 1 from ancestors where id=new.id
  ) then
    raise exception 'Account hierarchy cycle detected';
  end if;
  return new;
end $$;

drop trigger if exists trg_accounts_parent_same_org on public.accounts;
drop trigger if exists trg_accounts_validate_hierarchy on public.accounts;
create trigger trg_accounts_validate_hierarchy
before insert or update of parent_account_id,organization_id,account_class,type,normal_balance,is_control_account,allow_manual_posting
on public.accounts for each row execute function public.validate_account_hierarchy();

-- Control accounts never accept manual journal lines. System posting remains available
-- for legacy/system-controlled accounts because operational source types are not blocked.
create or replace function public.reject_manual_posting_to_control_account()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
declare
  blocked boolean;
  entry_source text;
begin
  select (coalesce(a.is_control_account,false) or not coalesce(a.allow_manual_posting,true)), je.source_type
    into blocked,entry_source
  from public.accounts a
  join public.journal_entries je on je.id=new.journal_entry_id
  where a.id=new.account_id;

  if coalesce(blocked,false) and lower(coalesce(entry_source,'manual')) in ('manual','journal','general_journal') then
    raise exception 'Manual posting to a control/non-posting account is not allowed';
  end if;
  return new;
end $$;

drop trigger if exists trg_journal_lines_reject_control_account on public.journal_lines;
create trigger trg_journal_lines_reject_control_account
before insert or update of journal_entry_id,account_id on public.journal_lines
for each row execute function public.reject_manual_posting_to_control_account();
