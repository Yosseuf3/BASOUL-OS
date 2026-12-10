-- BASOUL Accounting v1.8.0
-- Manual Journal Operations foundation.
-- Additive only. No Production data mutation is performed by this migration itself.

create or replace function public.save_manual_journal_draft(
  p_entry_id uuid,
  p_organization_id uuid,
  p_branch_id uuid,
  p_entry_date date,
  p_reference text,
  p_description text,
  p_lines jsonb,
  p_user_id uuid
) returns uuid
language plpgsql
security definer
set search_path to 'public','pg_temp'
as $function$
declare
  v_auth_user uuid:=auth.uid();
  v_app_user uuid;
  v_period_id uuid;
  v_entry_id uuid;
  v_entry_no bigint;
  v_currency char(3);
  v_line jsonb;
  v_line_no integer:=0;
  v_account public.accounts%rowtype;
  v_debit numeric(20,4);
  v_credit numeric(20,4);
  v_debit_total numeric(20,4):=0;
  v_credit_total numeric(20,4):=0;
  v_cost_center uuid;
  v_project uuid;
begin
  if v_auth_user is null then raise exception 'Authentication required'; end if;

  select id into v_app_user
  from public.app_users
  where auth_user_id=v_auth_user and is_active=true;
  if v_app_user is null then raise exception 'Application user not found'; end if;
  if p_user_id is null or p_user_id<>v_app_user then raise exception 'Journal user mismatch'; end if;

  if not private.can_account_org(p_organization_id) then
    raise exception 'Not authorized to maintain manual journals';
  end if;

  if p_entry_date is null then raise exception 'Journal date is required'; end if;
  if p_lines is null or jsonb_typeof(p_lines)<>'array' or jsonb_array_length(p_lines)<2 then
    raise exception 'At least two journal lines are required';
  end if;

  if not exists (
    select 1 from public.branches b
    where b.id=p_branch_id and b.organization_id=p_organization_id and b.is_active=true
  ) then raise exception 'Branch must be active and belong to the organization'; end if;

  select o.base_currency into v_currency
  from public.organizations o where o.id=p_organization_id;
  if v_currency is null then raise exception 'Organization not found'; end if;

  -- Drafts may be prepared for any existing fiscal period. Posting re-checks that the period is open.
  select fp.id into v_period_id
  from public.fiscal_periods fp
  join public.fiscal_years fy on fy.id=fp.fiscal_year_id
  where fy.organization_id=p_organization_id
    and p_entry_date between fp.starts_on and fp.ends_on
  order by fp.starts_on desc
  limit 1;
  if v_period_id is null then raise exception 'No fiscal period for journal date'; end if;

  -- Validate all lines and enforce double-entry equality before persisting the draft.
  for v_line in select value from jsonb_array_elements(p_lines) loop
    v_line_no:=v_line_no+1;
    v_debit:=coalesce(nullif(v_line->>'debit','')::numeric,0);
    v_credit:=coalesce(nullif(v_line->>'credit','')::numeric,0);

    if v_debit<0 or v_credit<0 then raise exception 'Debit and credit cannot be negative'; end if;
    if (v_debit=0 and v_credit=0) or (v_debit>0 and v_credit>0) then
      raise exception 'Line % must contain either debit or credit, but not both',v_line_no;
    end if;

    select * into v_account from public.accounts
    where id=(v_line->>'account_id')::uuid
      and organization_id=p_organization_id
      and is_active=true
      and allow_manual_posting=true
      and coalesce(is_control_account,false)=false;
    if not found then raise exception 'Invalid manual-posting account on line %',v_line_no; end if;

    v_cost_center:=nullif(v_line->>'cost_center_id','')::uuid;
    v_project:=nullif(v_line->>'project_id','')::uuid;
    if v_cost_center is not null and not exists(
      select 1 from public.cost_centers where id=v_cost_center and organization_id=p_organization_id and is_active
    ) then raise exception 'Invalid cost center on line %',v_line_no; end if;
    if v_project is not null and not exists(
      select 1 from public.projects where id=v_project and organization_id=p_organization_id and is_active
    ) then raise exception 'Invalid project on line %',v_line_no; end if;

    v_debit_total:=v_debit_total+v_debit;
    v_credit_total:=v_credit_total+v_credit;
  end loop;

  if v_debit_total<=0 or v_credit_total<=0 then raise exception 'Journal totals must be positive'; end if;
  if abs(v_debit_total-v_credit_total)>=0.005 then
    raise exception 'Journal is not balanced: debit %, credit %',v_debit_total,v_credit_total;
  end if;

  if p_entry_id is null then
    v_entry_no:=public.next_journal_number(p_organization_id);
    insert into public.journal_entries(
      organization_id,branch_id,fiscal_period_id,entry_no,entry_date,reference,description,
      source_type,source_id,currency,exchange_rate,status,created_by
    ) values(
      p_organization_id,p_branch_id,v_period_id,v_entry_no,p_entry_date,
      nullif(btrim(coalesce(p_reference,'')),''),nullif(btrim(coalesce(p_description,'')),''),
      'manual_journal',null,v_currency,1,'draft',v_app_user
    ) returning id into v_entry_id;
  else
    select id into v_entry_id
    from public.journal_entries
    where id=p_entry_id
      and organization_id=p_organization_id
      and source_type='manual_journal'
      and status='draft'
    for update;
    if v_entry_id is null then raise exception 'Editable manual journal draft not found'; end if;

    update public.journal_entries
    set branch_id=p_branch_id,
        fiscal_period_id=v_period_id,
        entry_date=p_entry_date,
        reference=nullif(btrim(coalesce(p_reference,'')),''),
        description=nullif(btrim(coalesce(p_description,'')),'')
    where id=v_entry_id;

    delete from public.journal_lines where journal_entry_id=v_entry_id;
  end if;

  v_line_no:=0;
  for v_line in select value from jsonb_array_elements(p_lines) loop
    v_line_no:=v_line_no+1;
    v_debit:=coalesce(nullif(v_line->>'debit','')::numeric,0);
    v_credit:=coalesce(nullif(v_line->>'credit','')::numeric,0);
    insert into public.journal_lines(
      journal_entry_id,line_no,account_id,description,debit,credit,debit_base,credit_base,cost_center_id,project_id
    ) values(
      v_entry_id,v_line_no,(v_line->>'account_id')::uuid,
      nullif(btrim(coalesce(v_line->>'description','')),''),
      v_debit,v_credit,v_debit,v_credit,
      nullif(v_line->>'cost_center_id','')::uuid,
      nullif(v_line->>'project_id','')::uuid
    );
  end loop;

  insert into public.audit_logs(organization_id,actor_user_id,entity_type,entity_id,action,new_data)
  values(
    p_organization_id,v_app_user,'journal_entry',v_entry_id,
    case when p_entry_id is null then 'manual_journal_draft_created' else 'manual_journal_draft_updated' end,
    jsonb_build_object('entry_date',p_entry_date,'debit_total',v_debit_total,'credit_total',v_credit_total,'source_type','manual_journal')
  );

  return v_entry_id;
end;
$function$;

create or replace function public.post_manual_journal(
  p_entry_id uuid,
  p_user_id uuid
) returns uuid
language plpgsql
security definer
set search_path to 'public','pg_temp'
as $function$
declare
  v_auth_user uuid:=auth.uid();
  v_app_user uuid;
  v_entry public.journal_entries%rowtype;
  v_period_id uuid;
  v_debit_total numeric(20,4);
  v_credit_total numeric(20,4);
begin
  if v_auth_user is null then raise exception 'Authentication required'; end if;
  select id into v_app_user from public.app_users where auth_user_id=v_auth_user and is_active=true;
  if v_app_user is null then raise exception 'Application user not found'; end if;
  if p_user_id is null or p_user_id<>v_app_user then raise exception 'Posting user mismatch'; end if;

  select * into v_entry from public.journal_entries
  where id=p_entry_id and source_type='manual_journal' and status='draft'
  for update;
  if not found then raise exception 'Manual journal draft not found'; end if;

  if not private.can_account_org(v_entry.organization_id) then
    raise exception 'Not authorized to post manual journals';
  end if;

  -- Hold a row lock through posting so a concurrent period close cannot race this check.
  select fp.id into v_period_id
    from public.fiscal_periods fp
    join public.fiscal_years fy on fy.id=fp.fiscal_year_id
    where fp.id=v_entry.fiscal_period_id
      and fy.organization_id=v_entry.organization_id
      and fp.status='open'
      and v_entry.entry_date between fp.starts_on and fp.ends_on
    for share of fp;
  if v_period_id is null then raise exception 'Fiscal period is not open for journal date'; end if;

  if not exists (
    select 1 from public.branches b
    where b.id=v_entry.branch_id
      and b.organization_id=v_entry.organization_id
      and b.is_active=true
  ) then raise exception 'Journal branch is no longer active or valid'; end if;

  if exists (
    select 1
    from public.journal_lines jl
    left join public.accounts a on a.id=jl.account_id
    where jl.journal_entry_id=v_entry.id
      and (a.id is null or a.organization_id<>v_entry.organization_id or not a.is_active
           or not a.allow_manual_posting or coalesce(a.is_control_account,false))
  ) then raise exception 'Journal contains an account that is no longer valid for manual posting'; end if;

  if exists (
    select 1
    from public.journal_lines jl
    left join public.cost_centers cc on cc.id=jl.cost_center_id
    left join public.projects p on p.id=jl.project_id
    where jl.journal_entry_id=v_entry.id
      and ((jl.cost_center_id is not null and
            (cc.id is null or cc.organization_id<>v_entry.organization_id or not cc.is_active))
        or (jl.project_id is not null and
            (p.id is null or p.organization_id<>v_entry.organization_id or not p.is_active)))
  ) then raise exception 'Journal contains a cost center or project that is no longer valid'; end if;

  select coalesce(sum(debit_base),0),coalesce(sum(credit_base),0)
  into v_debit_total,v_credit_total
  from public.journal_lines where journal_entry_id=v_entry.id;

  if v_debit_total<=0 or v_credit_total<=0 or abs(v_debit_total-v_credit_total)>=0.005 then
    raise exception 'Journal is not balanced and cannot be posted';
  end if;

  update public.journal_entries
  set status='posted',posted_at=now(),posted_by=v_app_user
  where id=v_entry.id;

  insert into public.audit_logs(organization_id,actor_user_id,entity_type,entity_id,action,new_data)
  values(
    v_entry.organization_id,v_app_user,'journal_entry',v_entry.id,'manual_journal_posted',
    jsonb_build_object('entry_no',v_entry.entry_no,'entry_date',v_entry.entry_date,'debit_total',v_debit_total,'credit_total',v_credit_total)
  );

  return v_entry.id;
end;
$function$;

-- Manual journals are mutated only through the validated SECURITY DEFINER RPCs.
-- These restrictive policies close direct client-table paths without changing
-- the behavior of any pre-v1.8 journal source.
drop policy if exists manual_journal_rpc_insert_only on public.journal_entries;
create policy manual_journal_rpc_insert_only
on public.journal_entries as restrictive for insert to authenticated
with check (source_type is distinct from 'manual_journal');

drop policy if exists manual_journal_rpc_update_only on public.journal_entries;
create policy manual_journal_rpc_update_only
on public.journal_entries as restrictive for update to authenticated
using (source_type is distinct from 'manual_journal')
with check (source_type is distinct from 'manual_journal');

drop policy if exists manual_journal_rpc_delete_only on public.journal_entries;
create policy manual_journal_rpc_delete_only
on public.journal_entries as restrictive for delete to authenticated
using (source_type is distinct from 'manual_journal');

drop policy if exists manual_journal_line_rpc_insert_only on public.journal_lines;
create policy manual_journal_line_rpc_insert_only
on public.journal_lines as restrictive for insert to authenticated
with check (not exists (
  select 1 from public.journal_entries je
  where je.id=journal_entry_id and je.source_type='manual_journal'
));

drop policy if exists manual_journal_line_rpc_update_only on public.journal_lines;
create policy manual_journal_line_rpc_update_only
on public.journal_lines as restrictive for update to authenticated
using (not exists (
  select 1 from public.journal_entries je
  where je.id=journal_entry_id and je.source_type='manual_journal'
))
with check (not exists (
  select 1 from public.journal_entries je
  where je.id=journal_entry_id and je.source_type='manual_journal'
));

drop policy if exists manual_journal_line_rpc_delete_only on public.journal_lines;
create policy manual_journal_line_rpc_delete_only
on public.journal_lines as restrictive for delete to authenticated
using (not exists (
  select 1 from public.journal_entries je
  where je.id=journal_entry_id and je.source_type='manual_journal'
));

revoke all on function public.save_manual_journal_draft(uuid,uuid,uuid,date,text,text,jsonb,uuid) from public,anon;
revoke all on function public.post_manual_journal(uuid,uuid) from public,anon;
grant execute on function public.save_manual_journal_draft(uuid,uuid,uuid,date,text,text,jsonb,uuid) to authenticated,service_role;
grant execute on function public.post_manual_journal(uuid,uuid) to authenticated,service_role;
