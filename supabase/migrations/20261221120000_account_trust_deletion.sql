-- BASOUL OS account trust layer (G1): in-app account deletion with grace.
--
-- MIGRATION ARTIFACT ONLY. This file is reviewed in a pull request and is
-- NOT applied to Production by merging. Apply to Staging first, run the
-- isolation checks in docs/operations/ACCOUNT_TRUST_SUPPORT.md, then apply
-- to Production only with separate explicit owner approval.
--
-- Policy (announced in the UI before confirmation; owner may change the
-- number before applying): DELETION_GRACE_DAYS = 30. The request can be
-- cancelled by the signed-in user during the grace period. After it, the
-- operator-scheduled private.execute_due_account_deletions() permanently
-- deletes the user's personal rows, memberships and auth account.
-- Shared organizations and other members' rows are never deleted. An
-- organization where the user is the only member is deleted with the
-- account. A sole owner of a shared organization must transfer ownership
-- first; the request is refused (and execution re-checks) so a shared
-- organization is never orphaned.
begin;

create table if not exists public.account_deletion_requests (
  user_id uuid primary key references auth.users(id) on delete cascade,
  requested_at timestamptz not null default now(),
  execute_after timestamptz not null,
  status text not null default 'pending'
    check (status in ('pending', 'cancelled', 'completed')),
  cancelled_at timestamptz,
  completed_at timestamptz
);

alter table public.account_deletion_requests enable row level security;
alter table public.account_deletion_requests force row level security;
revoke all on public.account_deletion_requests from public, anon, authenticated;
grant select on public.account_deletion_requests to authenticated;

drop policy if exists account_deletion_requests_select_own
  on public.account_deletion_requests;
create policy account_deletion_requests_select_own
  on public.account_deletion_requests
  for select to authenticated
  using (user_id = (select auth.uid()));
-- No insert/update/delete policy or grant: writes happen only through the
-- security-definer RPCs below, scoped to auth.uid().

create or replace function public.request_account_deletion(confirm_email text)
returns public.account_deletion_requests
language plpgsql security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  caller_email text;
  blocking integer;
  result public.account_deletion_requests;
begin
  if caller is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  select lower(email) into caller_email from auth.users where id = caller;
  if caller_email is null
     or lower(trim(coalesce(confirm_email, ''))) <> caller_email then
    raise exception 'Confirmation email does not match the account email'
      using errcode = '22023';
  end if;

  -- Sole active owner of a shared organization: refuse until ownership is
  -- transferred, so the organization and its other members are untouched.
  select count(*) into blocking
  from public.organization_memberships mine
  where mine.user_id = caller
    and mine.role = 'owner'
    and mine.status = 'active'
    and exists (
      select 1 from public.organization_memberships other
      where other.organization_id = mine.organization_id
        and other.user_id <> caller
        and other.status = 'active'
    )
    and not exists (
      select 1 from public.organization_memberships co_owner
      where co_owner.organization_id = mine.organization_id
        and co_owner.user_id <> caller
        and co_owner.role = 'owner'
        and co_owner.status = 'active'
    );
  if blocking > 0 then
    raise exception 'Transfer ownership of shared organizations before deleting your account'
      using errcode = '23514';
  end if;

  insert into public.account_deletion_requests (user_id, execute_after)
  values (caller, now() + interval '30 days')
  on conflict (user_id) do update
    set requested_at = now(),
        execute_after = now() + interval '30 days',
        status = 'pending',
        cancelled_at = null,
        completed_at = null
  returning * into result;
  return result;
end
$$;

create or replace function public.cancel_account_deletion()
returns public.account_deletion_requests
language plpgsql security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  result public.account_deletion_requests;
begin
  if caller is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  update public.account_deletion_requests
     set status = 'cancelled', cancelled_at = now()
   where user_id = caller and status = 'pending'
  returning * into result;
  if result.user_id is null then
    raise exception 'No pending account deletion request' using errcode = 'P0002';
  end if;
  return result;
end
$$;

revoke all on function public.request_account_deletion(text) from public, anon;
revoke all on function public.cancel_account_deletion() from public, anon;
grant execute on function public.request_account_deletion(text) to authenticated;
grant execute on function public.cancel_account_deletion() to authenticated;

-- Operator-only purge. Schedule daily (pg_cron) or run manually from the
-- Supabase SQL editor / a service-role job after the migration is approved
-- and applied. Never grant this to authenticated or anon.
create or replace function private.execute_due_account_deletions()
returns integer
language plpgsql security definer
set search_path = ''
as $$
declare
  target record;
  resource_table text;
  executed integer := 0;
begin
  for target in
    select request.user_id, lower(account.email) as email
    from public.account_deletion_requests request
    join auth.users account on account.id = request.user_id
    where request.status = 'pending'
      and request.execute_after <= now()
    order by request.execute_after
    for update of request skip locked
  loop
    -- Re-check the sole-owner guard at execution time; if ownership became
    -- blocking during the grace period, leave the request pending.
    if exists (
      select 1
      from public.organization_memberships mine
      where mine.user_id = target.user_id
        and mine.role = 'owner'
        and mine.status = 'active'
        and exists (
          select 1 from public.organization_memberships other
          where other.organization_id = mine.organization_id
            and other.user_id <> target.user_id
            and other.status = 'active'
        )
        and not exists (
          select 1 from public.organization_memberships co_owner
          where co_owner.organization_id = mine.organization_id
            and co_owner.user_id <> target.user_id
            and co_owner.role = 'owner'
            and co_owner.status = 'active'
        )
    ) then
      continue;
    end if;

    -- Personal rows only: every delete is scoped to the target user, so
    -- other members' rows in shared organizations are never touched.
    foreach resource_table in array array[
      'projects','tasks','clients','content_items','knowledge_items',
      'finance_transactions','activity_events','notifications',
      'architectural_drawings','architectural_reviews',
      'architectural_review_findings','architectural_analysis_runs',
      'architectural_plan_elements','architectural_review_comments',
      'project_files','project_notes'
    ] loop
      if to_regclass(format('public.%I', resource_table)) is not null
         and exists (
           select 1 from information_schema.columns columns
           where columns.table_schema = 'public'
             and columns.table_name = resource_table
             and columns.column_name = 'user_id'
         ) then
        execute format(
          'delete from public.%I where user_id = $1', resource_table
        ) using target.user_id;
      end if;
    end loop;

    -- Organizations where the user is the only member at all are deleted
    -- with the account (memberships/profiles cascade from organizations).
    delete from public.organizations organization
    where exists (
      select 1 from public.organization_memberships mine
      where mine.organization_id = organization.id
        and mine.user_id = target.user_id
    )
    and not exists (
      select 1 from public.organization_memberships other
      where other.organization_id = organization.id
        and other.user_id <> target.user_id
    );

    -- Shared organizations stay. Reassign creator/inviter references that
    -- restrict auth-user deletion to a remaining active owner/member.
    update public.organizations organization
       set created_by = successor.user_id
      from (
        select membership.organization_id,
               (array_agg(membership.user_id
                 order by (membership.role = 'owner') desc,
                          membership.created_at))[1] as user_id
        from public.organization_memberships membership
        where membership.user_id <> target.user_id
          and membership.status = 'active'
        group by membership.organization_id
      ) successor
     where organization.id = successor.organization_id
       and organization.created_by = target.user_id;

    if to_regclass('public.organization_invitations') is not null then
      update public.organization_invitations invitation
         set invited_by = successor.user_id
        from (
          select membership.organization_id,
                 (array_agg(membership.user_id
                   order by (membership.role = 'owner') desc,
                            membership.created_at))[1] as user_id
          from public.organization_memberships membership
          where membership.user_id <> target.user_id
            and membership.status = 'active'
          group by membership.organization_id
        ) successor
       where invitation.organization_id = successor.organization_id
         and invitation.invited_by = target.user_id;
      delete from public.organization_invitations
       where invited_by = target.user_id
          or lower(email) = target.email;
    end if;

    delete from public.organization_memberships
     where user_id = target.user_id;

    update public.account_deletion_requests
       set status = 'completed', completed_at = now()
     where user_id = target.user_id;

    -- Cascades any remaining memberships and the deletion request itself.
    delete from auth.users where id = target.user_id;
    executed := executed + 1;
  end loop;
  return executed;
end
$$;

revoke all on function private.execute_due_account_deletions()
  from public, anon, authenticated;
grant execute on function private.execute_due_account_deletions()
  to service_role;

commit;
