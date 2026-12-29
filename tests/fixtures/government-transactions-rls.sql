-- Government transactions RLS regression (synthetic identities from
-- project-files-rls-seed.sql):
--   org A=...001, org B=...002; 101 owner A/member B, 102 owner B only,
--   103 viewer A, 104 outsider, 105 suspended A, 106 admin A.
-- The migration under test is applied by scripts/test-project-files-rls.mjs
-- between the SETUP and ASSERT sections below (markers are comments only;
-- this file is split by the script, never run whole).

-- == SETUP ==
-- Minimal tasks table with the pre-existing IAM policy shape, so the
-- migration's assignee column + update-policy change run against reality.
-- Production shape (2026-12-29 diagnosis): there is NO public.profiles
-- table and NO supabase_migrations.schema_migrations ledger, and this
-- fixture deliberately creates neither. The assignee column pre-exists
-- with a foreign key to the wrong table, simulating the transformed
-- artifact whose production apply failed; the migration must repair the
-- FK to auth.users instead of silently keeping the wrong target (which
-- ADD COLUMN IF NOT EXISTS alone would do).
create table public.legacy_assignee_refs (id uuid primary key);
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  user_id uuid not null,
  project_id uuid,
  assignee_id uuid references public.legacy_assignee_refs(id) on delete set null,
  title text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.tasks enable row level security;
alter table public.tasks force row level security;
create policy tasks_org_select on public.tasks for select to authenticated
  using (private.has_permission(organization_id,'read'));
create policy tasks_org_insert on public.tasks for insert to authenticated
  with check (private.has_permission(organization_id,'create') and user_id=(select auth.uid()));
create policy tasks_org_update on public.tasks for update to authenticated
  using (private.has_permission(organization_id,'update'))
  with check (private.has_permission(organization_id,'update') and user_id=(select auth.uid()));
create policy tasks_org_delete on public.tasks for delete to authenticated
  using (private.has_permission(organization_id,'delete'));
grant select,insert,update,delete on public.tasks to authenticated;
revoke all on public.tasks from anon;

-- == ASSERT ==
begin;
-- The migration ran with no profiles table and no migration ledger, and
-- both assignee foreign keys now target auth.users (the tasks one was
-- repaired from the wrong pre-existing target above).
do $$ begin
  assert to_regclass('public.profiles') is null,'fixture must have no profiles table';
  assert to_regclass('supabase_migrations.schema_migrations') is null,'fixture must have no migration ledger';
  assert exists (
    select 1 from pg_constraint constraint_row
    where constraint_row.conrelid = 'public.tasks'::regclass
      and constraint_row.contype = 'f'
      and constraint_row.confrelid = 'auth.users'::regclass
      and constraint_row.conkey[1] = (
        select attnum from pg_attribute
        where attrelid = 'public.tasks'::regclass and attname = 'assignee_id')
  ),'tasks.assignee_id FK must target auth.users';
  assert not exists (
    select 1 from pg_constraint constraint_row
    where constraint_row.conrelid = 'public.tasks'::regclass
      and constraint_row.contype = 'f'
      and constraint_row.confrelid = 'public.legacy_assignee_refs'::regclass
  ),'wrong-target tasks.assignee_id FK must be dropped';
  assert exists (
    select 1 from pg_constraint constraint_row
    where constraint_row.conrelid = 'public.government_transactions'::regclass
      and constraint_row.contype = 'f'
      and constraint_row.confrelid = 'auth.users'::regclass
      and constraint_row.conkey[1] = (
        select attnum from pg_attribute
        where attrelid = 'public.government_transactions'::regclass
          and attname = 'assignee_id')
  ),'government_transactions.assignee_id FK must target auth.users';
end $$;
-- Seed as the local test administrator (superuser): one transaction per org.
insert into public.government_transactions
  (id,organization_id,user_id,project_id,assignee_id,type,authority,status,request_number,owner_name)
values
  ('00000000-0000-0000-0000-000000000501','00000000-0000-0000-0000-000000000001',
   '00000000-0000-0000-0000-000000000101','00000000-0000-0000-0000-000000000201',
   '00000000-0000-0000-0000-000000000106','building_license','balady','in_office','REQ-A-1','Owner A'),
  ('00000000-0000-0000-0000-000000000502','00000000-0000-0000-0000-000000000002',
   '00000000-0000-0000-0000-000000000102','00000000-0000-0000-0000-000000000202',
   null,'survey_decision','balady','at_municipality','REQ-B-1','Owner B');
insert into public.project_files(id,user_id,organization_id,project_id,name,storage_path,file_size) values
  ('00000000-0000-0000-0000-000000000303','00000000-0000-0000-0000-000000000102',
   '00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000202','b-file','b-file',1);

set local role authenticated;

-- Other-tenant owner sees only their own organization, never A.
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000102',true);
do $$ begin
  assert (select count(*) from public.government_transactions)=1,'B owner must see exactly one transaction';
  assert (select request_number from public.government_transactions)='REQ-B-1','B owner must not see A transaction';
  assert (select count(*) from public.government_transaction_events
          where transaction_id='00000000-0000-0000-0000-000000000501')=0,'B owner must not see A events';
  begin
    insert into public.government_transactions(organization_id,user_id,request_number)
    values('00000000-0000-0000-0000-000000000001',auth.uid(),'REQ-FORGED');
    raise exception 'Cross-org INSERT accepted';
  exception when insufficient_privilege then null; end;
end $$;

-- Outsider and suspended member see nothing.
do $$ declare identity text; begin
  foreach identity in array array['104','105'] loop
    perform set_config('request.jwt.claim.sub','00000000-0000-0000-0000-'||lpad(identity,12,'0'),true);
    assert (select count(*) from public.government_transactions)=0,'No access for '||identity;
    assert (select count(*) from public.government_transaction_attachments)=0,'No attachments for '||identity;
  end loop;
end $$;

-- Viewer reads A but cannot write.
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000103',true);
do $$ declare n integer; begin
  assert (select count(*) from public.government_transactions)=1,'Viewer reads own org';
  begin
    insert into public.government_transactions(organization_id,user_id,request_number)
    values('00000000-0000-0000-0000-000000000001',auth.uid(),'REQ-VIEWER');
    raise exception 'Viewer INSERT accepted';
  exception when insufficient_privilege then null; end;
  update public.government_transactions set status='completed' where request_number='REQ-A-1';
  get diagnostics n=row_count; assert n=0,'Viewer UPDATE must affect zero rows';
end $$;

-- Assigned engineer (106, not the creator) moves the transaction; the
-- database writes the "what changed" event; identity stays frozen.
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000106',true);
do $$ declare n integer; begin
  update public.government_transactions set status='at_municipality' where request_number='REQ-A-1';
  get diagnostics n=row_count; assert n=1,'Assignee UPDATE';
  assert exists(
    select 1 from public.government_transaction_events
    where transaction_id='00000000-0000-0000-0000-000000000501'
      and event_type='status_changed' and from_status='in_office' and to_status='at_municipality'
      and user_id='00000000-0000-0000-0000-000000000106'
  ),'Status event recorded by trigger';
  begin
    update public.government_transactions
    set organization_id='00000000-0000-0000-0000-000000000002' where request_number='REQ-A-1';
    raise exception 'Organization move accepted';
  exception when insufficient_privilege or check_violation then null; end;
  begin
    update public.government_transaction_events set summary='tampered';
    raise exception 'Event UPDATE accepted';
  exception when insufficient_privilege then null; end;
  begin
    delete from public.government_transaction_events;
    raise exception 'Event DELETE accepted';
  exception when insufficient_privilege then null; end;
end $$;

-- Owner A: assignee must be an active member of A; project must be in A;
-- attachment cannot link a B project file.
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000101',true);
do $$ begin
  begin
    insert into public.government_transactions(organization_id,user_id,assignee_id,request_number)
    values('00000000-0000-0000-0000-000000000001',auth.uid(),
           '00000000-0000-0000-0000-000000000102','REQ-BAD-ASSIGNEE');
    raise exception 'Non-member assignee accepted';
  exception when check_violation then null; end;
  begin
    insert into public.government_transactions(organization_id,user_id,project_id,request_number)
    values('00000000-0000-0000-0000-000000000001',auth.uid(),
           '00000000-0000-0000-0000-000000000202','REQ-BAD-PROJECT');
    raise exception 'Cross-org project accepted';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.government_transaction_attachments
      (organization_id,transaction_id,project_file_id,label,status)
    values('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000501',
           '00000000-0000-0000-0000-000000000303','صك الملكية','uploaded');
    raise exception 'Cross-org project file link accepted';
  exception when insufficient_privilege then null; end;
  insert into public.government_transaction_attachments
    (organization_id,transaction_id,project_file_id,label,status)
  values('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000501',
         '00000000-0000-0000-0000-000000000301','صك الملكية','uploaded');
  assert (select count(*) from public.government_transaction_attachments)=1,'Same-org attachment';
  -- Duplicate request number in same org+authority is rejected.
  begin
    insert into public.government_transactions(organization_id,user_id,request_number)
    values('00000000-0000-0000-0000-000000000001',auth.uid(),'REQ-A-1');
    raise exception 'Duplicate request number accepted';
  exception when unique_violation then null; end;
  -- Task assignment: create assigned to 106.
  insert into public.tasks(organization_id,user_id,project_id,assignee_id,title)
  values('00000000-0000-0000-0000-000000000001',auth.uid(),
         '00000000-0000-0000-0000-000000000201','00000000-0000-0000-0000-000000000106','Assigned task');
  begin
    insert into public.tasks(organization_id,user_id,assignee_id,title)
    values('00000000-0000-0000-0000-000000000001',auth.uid(),
           '00000000-0000-0000-0000-000000000102','Bad assignee task');
    raise exception 'Non-member task assignee accepted';
  exception when check_violation then null; end;
end $$;

-- Assigned engineer updates the task they did not create; B owner sees none.
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000106',true);
do $$ declare n integer; begin
  update public.tasks set title='Assigned task (done)' where title='Assigned task';
  get diagnostics n=row_count; assert n=1,'Task assignee UPDATE';
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000102',true);
do $$ begin
  assert (select count(*) from public.tasks)=0,'B owner must not see A tasks';
end $$;

reset role;
do $$ begin
  assert (select relrowsecurity and relforcerowsecurity from pg_class
          where oid='public.government_transactions'::regclass),'RLS forced on transactions';
  assert (select relrowsecurity and relforcerowsecurity from pg_class
          where oid='public.government_transaction_events'::regclass),'RLS forced on events';
  assert (select relrowsecurity and relforcerowsecurity from pg_class
          where oid='public.government_transaction_attachments'::regclass),'RLS forced on attachments';
end $$;
set local role anon;
do $$ begin
  begin perform * from public.government_transactions; raise exception 'Anon transaction access';
  exception when insufficient_privilege then null; end;
  begin perform * from public.government_transaction_events; raise exception 'Anon event access';
  exception when insufficient_privilege then null; end;
end $$;
rollback;
