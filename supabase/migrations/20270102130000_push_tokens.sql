-- Push tokens for BASOUL OS mobile (owner decision 2027-01-02).
-- DRAFT ONLY in this PR: applying to production is an owner gate and has
-- NOT been done. The mobile app fails soft until this table exists
-- (token kept on-device, local deadline reminders unaffected).
--
-- A token belongs to exactly one user; the organization is recorded for
-- scoping deadline pushes. RLS: a signed-in user sees and manages only
-- their own tokens — never another account's, never another
-- organization's. No anon access. The web sender route reads the caller's
-- own tokens with the caller's JWT (RLS), so no service-role secret is
-- needed anywhere in this feature.

create table if not exists public.push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  organization_id uuid references public.organizations (id) on delete set null,
  token text not null unique,
  platform text not null check (platform in ('ios', 'android', 'web')),
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists push_tokens_user_idx on public.push_tokens (user_id);
create index if not exists push_tokens_org_idx on public.push_tokens (organization_id);

alter table public.push_tokens enable row level security;
alter table public.push_tokens force row level security;

drop policy if exists push_tokens_own_select on public.push_tokens;
create policy push_tokens_own_select on public.push_tokens
for select to authenticated
using (user_id = (select auth.uid()));

drop policy if exists push_tokens_own_insert on public.push_tokens;
create policy push_tokens_own_insert on public.push_tokens
for insert to authenticated
with check (user_id = (select auth.uid()));

drop policy if exists push_tokens_own_update on public.push_tokens;
create policy push_tokens_own_update on public.push_tokens
for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists push_tokens_own_delete on public.push_tokens;
create policy push_tokens_own_delete on public.push_tokens
for delete to authenticated
using (user_id = (select auth.uid()));

revoke all on public.push_tokens from anon, public;
revoke references, trigger, truncate on public.push_tokens from authenticated;
grant select, insert, update, delete on public.push_tokens to authenticated;
