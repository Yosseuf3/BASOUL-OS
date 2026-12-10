-- Additive BASOUL AI storage. Legacy r1_* tables remain migration-only.
create table public.ai_sessions (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade, title text not null default 'New conversation' check(length(title) between 1 and 160),
  status text not null default 'active' check(status in ('active','archived')), private_session boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index ai_sessions_scope_recent_idx on public.ai_sessions(organization_id,user_id,updated_at desc);

create table public.ai_messages (
  id uuid primary key default gen_random_uuid(), session_id uuid not null references public.ai_sessions(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade, user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check(role in ('user','assistant')), content text not null check(length(content) between 1 and 12000),
  provider text, metadata jsonb not null default '{}', created_at timestamptz not null default now()
);
create index ai_messages_session_created_idx on public.ai_messages(session_id,created_at);

create table public.ai_memories (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  domain text not null check(domain in ('conversation','project','decision','preference','person','ecosystem_event','goal','routine')),
  content text not null check(length(content) between 1 and 12000), summary text not null check(length(summary) between 1 and 500),
  source text not null check(length(source) between 1 and 200), source_reference text, confidence real not null default 1 check(confidence between 0 and 1),
  importance integer not null default 3 check(importance between 1 and 5), tags text[] not null default '{}',
  retention_state text not null default 'active' check(retention_state in ('active','expired','deleted')), expires_at timestamptz,
  soft_deleted_at timestamptz, last_accessed_at timestamptz not null default now(), created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index ai_memories_scope_recent_idx on public.ai_memories(organization_id,user_id,updated_at desc);

create table public.ai_personality_profiles (
  organization_id uuid not null references public.organizations(id) on delete cascade, user_id uuid not null references auth.users(id) on delete cascade,
  mode text not null default 'companion' check(mode in ('companion','executive','engineering','creative','research','quiet')),
  preferences jsonb not null default '{}', schema_version integer not null default 1, updated_at timestamptz not null default now(),
  primary key(organization_id,user_id)
);

alter table public.ai_sessions enable row level security; alter table public.ai_messages enable row level security;
alter table public.ai_memories enable row level security; alter table public.ai_personality_profiles enable row level security;
grant select,insert,update,delete on public.ai_sessions,public.ai_messages,public.ai_memories,public.ai_personality_profiles to authenticated;

create policy "ai_sessions_select" on public.ai_sessions for select to authenticated using (user_id=(select auth.uid()) and private.member_role(organization_id) is not null);
create policy "ai_sessions_insert" on public.ai_sessions for insert to authenticated with check (user_id=(select auth.uid()) and private.member_role(organization_id) is not null);
create policy "ai_sessions_update" on public.ai_sessions for update to authenticated using (user_id=(select auth.uid()) and private.member_role(organization_id) is not null) with check(user_id=(select auth.uid()) and private.member_role(organization_id) is not null);
create policy "ai_sessions_delete" on public.ai_sessions for delete to authenticated using (user_id=(select auth.uid()) and private.member_role(organization_id) is not null);

create policy "ai_messages_select" on public.ai_messages for select to authenticated using (user_id=(select auth.uid()) and private.member_role(organization_id) is not null);
create policy "ai_messages_insert" on public.ai_messages for insert to authenticated with check (user_id=(select auth.uid()) and private.member_role(organization_id) is not null and exists(select 1 from public.ai_sessions s where s.id=session_id and s.organization_id=ai_messages.organization_id and s.user_id=(select auth.uid())));
create policy "ai_messages_delete" on public.ai_messages for delete to authenticated using (user_id=(select auth.uid()) and private.member_role(organization_id) is not null);

create policy "ai_memories_select" on public.ai_memories for select to authenticated using (user_id=(select auth.uid()) and private.member_role(organization_id) is not null);
create policy "ai_memories_insert" on public.ai_memories for insert to authenticated with check (user_id=(select auth.uid()) and private.member_role(organization_id) is not null);
create policy "ai_memories_update" on public.ai_memories for update to authenticated using (user_id=(select auth.uid()) and private.member_role(organization_id) is not null) with check(user_id=(select auth.uid()) and private.member_role(organization_id) is not null);
create policy "ai_memories_delete" on public.ai_memories for delete to authenticated using (user_id=(select auth.uid()) and private.member_role(organization_id) is not null);

create policy "ai_personality_select" on public.ai_personality_profiles for select to authenticated using (user_id=(select auth.uid()) and private.member_role(organization_id) is not null);
create policy "ai_personality_insert" on public.ai_personality_profiles for insert to authenticated with check (user_id=(select auth.uid()) and private.member_role(organization_id) is not null);
create policy "ai_personality_update" on public.ai_personality_profiles for update to authenticated using (user_id=(select auth.uid()) and private.member_role(organization_id) is not null) with check(user_id=(select auth.uid()) and private.member_role(organization_id) is not null);
create policy "ai_personality_delete" on public.ai_personality_profiles for delete to authenticated using (user_id=(select auth.uid()) and private.member_role(organization_id) is not null);

-- Tenant and owner scope are immutable even when one user belongs to multiple organizations.
create function private.enforce_ai_immutable_scope() returns trigger language plpgsql set search_path='' as $$
begin
  if new.organization_id <> old.organization_id or new.user_id <> old.user_id then
    raise exception 'AI tenant scope is immutable';
  end if;
  return new;
end $$;
create trigger ai_sessions_immutable_scope before update on public.ai_sessions for each row execute function private.enforce_ai_immutable_scope();
create trigger ai_memories_immutable_scope before update on public.ai_memories for each row execute function private.enforce_ai_immutable_scope();
create trigger ai_personality_immutable_scope before update on public.ai_personality_profiles for each row execute function private.enforce_ai_immutable_scope();
