-- Government transactions core (Phase A): Balady-style pipeline tracking.
--
-- Manual entry + CSV import + a user-pasted deep link only. There is NO
-- official Balady integration, no credential handling and no scraping here.
--
-- Tenant isolation follows the IAM model: organization_id on every row,
-- RLS enabled AND forced, command-specific private.has_permission(...)
-- policies, no anon grants. An organization the signed-in account does not
-- belong to can never be read or written through these policies.
--
-- This migration is NOT applied to production by merging alone; it must be
-- applied deliberately and verified afterwards (see PR description).
begin;

-- ---------------------------------------------------------------------------
-- Task assignment (also closes the general OS gap: tasks had no assignee).
-- ---------------------------------------------------------------------------
alter table public.tasks
  add column if not exists assignee_id uuid references auth.users(id) on delete set null;

create index if not exists tasks_org_assignee_idx
  on public.tasks (organization_id, assignee_id)
  where assignee_id is not null;

-- An assignee must be an ACTIVE member of the same organization. A plain FK
-- to auth.users cannot express that, so a trigger enforces it for both
-- tasks and government transactions.
create or replace function private.assert_active_assignee()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.assignee_id is not null and not exists (
    select 1
    from public.organization_memberships membership
    where membership.organization_id = new.organization_id
      and membership.user_id = new.assignee_id
      and membership.status = 'active'
  ) then
    raise exception 'assignee must be an active member of the organization'
      using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function private.assert_active_assignee() from public, anon, authenticated;

drop trigger if exists tasks_assert_active_assignee on public.tasks;
create trigger tasks_assert_active_assignee
before insert or update of assignee_id, organization_id on public.tasks
for each row execute function private.assert_active_assignee();

-- Identity columns never move between tenants or creators after insert.
create or replace function private.freeze_identity_columns()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.organization_id is distinct from old.organization_id
     or new.user_id is distinct from old.user_id
     or new.created_at is distinct from old.created_at then
    raise exception 'organization_id, user_id and created_at are immutable'
      using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function private.freeze_identity_columns() from public, anon, authenticated;

drop trigger if exists tasks_freeze_identity on public.tasks;
create trigger tasks_freeze_identity
before update on public.tasks
for each row execute function private.freeze_identity_columns();

-- The assigned engineer (not only the creator) must be able to update the
-- task. Organization membership + 'update' permission is the boundary;
-- identity columns stay frozen by the trigger above.
drop policy if exists tasks_org_update on public.tasks;
create policy tasks_org_update on public.tasks
for update to authenticated
using (private.has_permission(organization_id, 'update'))
with check (private.has_permission(organization_id, 'update'));

-- ---------------------------------------------------------------------------
-- Government transactions
-- ---------------------------------------------------------------------------
create table if not exists public.government_transactions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  assignee_id uuid references auth.users(id) on delete set null,
  type text not null default 'other' check (type in (
    'survey_decision','building_license','structural_license',
    'supervision','subdivision','qualification','other'
  )),
  authority text not null default 'balady' check (authority in (
    'balady','municipality','chamber','engineers_authority','other'
  )),
  status text not null default 'sent_to_office' check (status in (
    'sent_to_office','in_office','at_municipality',
    'approved_awaiting_payment','completed','returned'
  )),
  request_number text not null check (char_length(trim(request_number)) between 1 and 64),
  owner_name text check (owner_name is null or char_length(owner_name) <= 160),
  received_date date,
  status_changed_at timestamptz not null default now(),
  deadline_at timestamptz,
  external_url text check (
    external_url is null
    or (char_length(external_url) <= 2048 and external_url ~ '^https?://')
  ),
  notes text check (notes is null or char_length(notes) <= 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists government_transactions_org_authority_number_key
  on public.government_transactions (organization_id, authority, request_number);
create index if not exists government_transactions_org_status_idx
  on public.government_transactions (organization_id, status, deadline_at);
create index if not exists government_transactions_org_assignee_idx
  on public.government_transactions (organization_id, assignee_id)
  where assignee_id is not null;
create index if not exists government_transactions_project_idx
  on public.government_transactions (project_id)
  where project_id is not null;

-- Append-only "what changed" log.
create table if not exists public.government_transaction_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  transaction_id uuid not null references public.government_transactions(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  event_type text not null check (event_type in (
    'created','status_changed','assignee_changed','deadline_changed',
    'attachment_changed','updated','imported'
  )),
  from_status text,
  to_status text,
  summary text not null check (char_length(summary) between 1 and 500),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists government_transaction_events_tx_idx
  on public.government_transaction_events (transaction_id, created_at desc);
create index if not exists government_transaction_events_org_idx
  on public.government_transaction_events (organization_id, created_at desc);

-- Required-attachment checklist; an item may link to a project file.
create table if not exists public.government_transaction_attachments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  transaction_id uuid not null references public.government_transactions(id) on delete cascade,
  project_file_id uuid references public.project_files(id) on delete set null,
  label text not null check (char_length(trim(label)) between 1 and 160),
  status text not null default 'missing' check (status in ('uploaded','missing','returned')),
  note text check (note is null or char_length(note) <= 1000),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists government_transaction_attachments_tx_idx
  on public.government_transaction_attachments (transaction_id, sort_order);

-- ---------------------------------------------------------------------------
-- Triggers: timestamps, assignee membership, identity freeze, event log.
-- ---------------------------------------------------------------------------
create or replace function private.govtx_touch()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  if tg_op = 'UPDATE' and new.status is distinct from old.status then
    new.status_changed_at = now();
  end if;
  return new;
end;
$$;
revoke all on function private.govtx_touch() from public, anon, authenticated;

drop trigger if exists government_transactions_touch on public.government_transactions;
create trigger government_transactions_touch
before update on public.government_transactions
for each row execute function private.govtx_touch();

drop trigger if exists government_transactions_assert_assignee on public.government_transactions;
create trigger government_transactions_assert_assignee
before insert or update of assignee_id, organization_id on public.government_transactions
for each row execute function private.assert_active_assignee();

drop trigger if exists government_transactions_freeze_identity on public.government_transactions;
create trigger government_transactions_freeze_identity
before update on public.government_transactions
for each row execute function private.freeze_identity_columns();

create or replace function private.govtx_touch_attachment()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
revoke all on function private.govtx_touch_attachment() from public, anon, authenticated;

drop trigger if exists government_transaction_attachments_touch on public.government_transaction_attachments;
create trigger government_transaction_attachments_touch
before update on public.government_transaction_attachments
for each row execute function private.govtx_touch_attachment();

-- The event log is written by the database, not the client, so a status
-- change can never silently skip its "what changed" entry.
create or replace function private.govtx_record_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.government_transaction_events
      (organization_id, transaction_id, user_id, event_type, to_status, summary)
    values
      (new.organization_id, new.id, (select auth.uid()), 'created', new.status, 'أُنشئت المعاملة');
    return new;
  end if;

  if new.status is distinct from old.status then
    insert into public.government_transaction_events
      (organization_id, transaction_id, user_id, event_type, from_status, to_status, summary)
    values
      (new.organization_id, new.id, (select auth.uid()), 'status_changed',
       old.status, new.status, 'تغيّرت الحالة');
  end if;
  if new.assignee_id is distinct from old.assignee_id then
    insert into public.government_transaction_events
      (organization_id, transaction_id, user_id, event_type, summary, metadata)
    values
      (new.organization_id, new.id, (select auth.uid()), 'assignee_changed',
       'تغيّر المهندس المسؤول',
       jsonb_build_object('from_assignee_id', old.assignee_id, 'to_assignee_id', new.assignee_id));
  end if;
  if new.deadline_at is distinct from old.deadline_at then
    insert into public.government_transaction_events
      (organization_id, transaction_id, user_id, event_type, summary, metadata)
    values
      (new.organization_id, new.id, (select auth.uid()), 'deadline_changed',
       'تغيّرت المهلة',
       jsonb_build_object('from_deadline_at', old.deadline_at, 'to_deadline_at', new.deadline_at));
  end if;
  return new;
end;
$$;
revoke all on function private.govtx_record_event() from public, anon, authenticated;

drop trigger if exists government_transactions_record_event on public.government_transactions;
create trigger government_transactions_record_event
after insert or update on public.government_transactions
for each row execute function private.govtx_record_event();

create or replace function private.govtx_attachment_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  target record;
begin
  target := case when tg_op = 'DELETE' then old else new end;
  -- During a cascading transaction delete the parent may already be gone;
  -- the log row would violate its FK, so skip instead of failing the delete.
  if not exists (
    select 1 from public.government_transactions tx where tx.id = target.transaction_id
  ) then
    return target;
  end if;
  if tg_op = 'UPDATE' and new.status is not distinct from old.status
     and new.label is not distinct from old.label then
    return new;
  end if;
  insert into public.government_transaction_events
    (organization_id, transaction_id, user_id, event_type, summary, metadata)
  values
    (target.organization_id, target.transaction_id, (select auth.uid()),
     'attachment_changed',
     case tg_op
       when 'INSERT' then 'أُضيف مرفق مطلوب: ' || target.label
       when 'DELETE' then 'حُذف مرفق مطلوب: ' || target.label
       else 'تغيّرت حالة المرفق: ' || target.label
     end,
     jsonb_build_object('attachment_id', target.id, 'status', target.status));
  return target;
end;
$$;
revoke all on function private.govtx_attachment_event() from public, anon, authenticated;

drop trigger if exists government_transaction_attachments_event on public.government_transaction_attachments;
create trigger government_transaction_attachments_event
after insert or update or delete on public.government_transaction_attachments
for each row execute function private.govtx_attachment_event();

-- ---------------------------------------------------------------------------
-- RLS: own-organization only, deny by default.
-- ---------------------------------------------------------------------------
alter table public.government_transactions enable row level security;
alter table public.government_transactions force row level security;
alter table public.government_transaction_events enable row level security;
alter table public.government_transaction_events force row level security;
alter table public.government_transaction_attachments enable row level security;
alter table public.government_transaction_attachments force row level security;

drop policy if exists government_transactions_org_select on public.government_transactions;
create policy government_transactions_org_select on public.government_transactions
for select to authenticated
using (private.has_permission(organization_id, 'read'));

drop policy if exists government_transactions_org_insert on public.government_transactions;
create policy government_transactions_org_insert on public.government_transactions
for insert to authenticated
with check (
  private.has_permission(organization_id, 'create')
  and user_id = (select auth.uid())
  and (
    project_id is null
    or exists (
      select 1 from public.projects p
      where p.id = government_transactions.project_id
        and p.organization_id = government_transactions.organization_id
    )
  )
);

-- Any active member with 'update' (e.g. the assigned engineer) may move the
-- transaction; identity columns are frozen by trigger, and the linked
-- project must stay inside the same organization.
drop policy if exists government_transactions_org_update on public.government_transactions;
create policy government_transactions_org_update on public.government_transactions
for update to authenticated
using (private.has_permission(organization_id, 'update'))
with check (
  private.has_permission(organization_id, 'update')
  and (
    project_id is null
    or exists (
      select 1 from public.projects p
      where p.id = government_transactions.project_id
        and p.organization_id = government_transactions.organization_id
    )
  )
);

drop policy if exists government_transactions_org_delete on public.government_transactions;
create policy government_transactions_org_delete on public.government_transactions
for delete to authenticated
using (private.has_permission(organization_id, 'delete'));

-- Events: readable by the organization, appendable by members, never
-- editable or deletable through the API (no update/delete policy or grant).
drop policy if exists government_transaction_events_org_select on public.government_transaction_events;
create policy government_transaction_events_org_select on public.government_transaction_events
for select to authenticated
using (private.has_permission(organization_id, 'read'));

drop policy if exists government_transaction_events_org_insert on public.government_transaction_events;
create policy government_transaction_events_org_insert on public.government_transaction_events
for insert to authenticated
with check (
  private.has_permission(organization_id, 'create')
  and user_id = (select auth.uid())
  and exists (
    select 1 from public.government_transactions tx
    where tx.id = government_transaction_events.transaction_id
      and tx.organization_id = government_transaction_events.organization_id
  )
);

drop policy if exists government_transaction_attachments_org_select on public.government_transaction_attachments;
create policy government_transaction_attachments_org_select on public.government_transaction_attachments
for select to authenticated
using (private.has_permission(organization_id, 'read'));

drop policy if exists government_transaction_attachments_org_insert on public.government_transaction_attachments;
create policy government_transaction_attachments_org_insert on public.government_transaction_attachments
for insert to authenticated
with check (
  private.has_permission(organization_id, 'create')
  and exists (
    select 1 from public.government_transactions tx
    where tx.id = government_transaction_attachments.transaction_id
      and tx.organization_id = government_transaction_attachments.organization_id
  )
  and (
    project_file_id is null
    or exists (
      select 1 from public.project_files pf
      where pf.id = government_transaction_attachments.project_file_id
        and pf.organization_id = government_transaction_attachments.organization_id
    )
  )
);

drop policy if exists government_transaction_attachments_org_update on public.government_transaction_attachments;
create policy government_transaction_attachments_org_update on public.government_transaction_attachments
for update to authenticated
using (private.has_permission(organization_id, 'update'))
with check (
  private.has_permission(organization_id, 'update')
  and exists (
    select 1 from public.government_transactions tx
    where tx.id = government_transaction_attachments.transaction_id
      and tx.organization_id = government_transaction_attachments.organization_id
  )
  and (
    project_file_id is null
    or exists (
      select 1 from public.project_files pf
      where pf.id = government_transaction_attachments.project_file_id
        and pf.organization_id = government_transaction_attachments.organization_id
    )
  )
);

drop policy if exists government_transaction_attachments_org_delete on public.government_transaction_attachments;
create policy government_transaction_attachments_org_delete on public.government_transaction_attachments
for delete to authenticated
using (private.has_permission(organization_id, 'delete'));

revoke all on public.government_transactions from anon, public;
revoke all on public.government_transaction_events from anon, public;
revoke all on public.government_transaction_attachments from anon, public;
revoke references, trigger, truncate on public.government_transactions from authenticated;
revoke references, trigger, truncate on public.government_transaction_events from authenticated;
revoke references, trigger, truncate on public.government_transaction_attachments from authenticated;
grant select, insert, update, delete on public.government_transactions to authenticated;
grant select, insert on public.government_transaction_events to authenticated;
grant select, insert, update, delete on public.government_transaction_attachments to authenticated;

commit;
