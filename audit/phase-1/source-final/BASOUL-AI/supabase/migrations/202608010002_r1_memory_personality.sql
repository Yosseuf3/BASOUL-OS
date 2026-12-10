-- YOSSEUF R1 v0.4.0: transparent memory and versioned personality.
create extension if not exists vector with schema extensions;

alter table public.r1_memories rename column kind to domain;
alter table public.r1_memories rename column deleted_at to soft_deleted_at;
alter table public.r1_memories add column summary text not null default '' check (length(summary) <= 500);
alter table public.r1_memories add column source_reference text;
alter table public.r1_memories add column last_accessed_at timestamptz not null default now();
alter table public.r1_memories add column embedding extensions.vector(1536);
alter table public.r1_memories drop constraint if exists r1_memories_kind_check;
alter table public.r1_memories add constraint r1_memories_domain_check check (domain in ('conversation','project','decision','preference','person','ecosystem_event','goal','routine'));
drop index if exists public.r1_memories_user_kind_idx;
create index r1_memories_user_domain_idx on public.r1_memories(user_id,domain,retention_state);
create index r1_memories_recent_idx on public.r1_memories(user_id,last_accessed_at desc) where retention_state='active';
create index r1_memories_importance_idx on public.r1_memories(user_id,importance desc) where retention_state='active';
create index r1_memories_embedding_idx on public.r1_memories using hnsw (embedding vector_cosine_ops) where retention_state='active';

create table public.r1_memory_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  memory_enabled boolean not null default true,
  private_sessions_default boolean not null default false,
  category_rules jsonb not null default '{}',
  retention_days integer check (retention_days between 1 and 3650),
  updated_at timestamptz not null default now()
);
create table public.r1_personality_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  schema_version integer not null default 1,
  profile_version text not null default '1.0.0',
  mode text not null default 'companion' check (mode in ('companion','executive','engineering','creative','research','quiet')),
  preferences jsonb not null default '{}',
  updated_at timestamptz not null default now()
);
create table public.r1_memory_audit (
  id uuid primary key default extensions.gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  memory_id uuid references public.r1_memories(id) on delete set null,
  action text not null check (action in ('proposed','accepted','edited','rejected','retrieved','forgotten','exported','expired','hard_deleted')),
  reason text,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index r1_memory_audit_user_created_idx on public.r1_memory_audit(user_id,created_at desc);

alter table public.r1_memory_preferences enable row level security;
alter table public.r1_personality_profiles enable row level security;
alter table public.r1_memory_audit enable row level security;
grant select,insert,update,delete on public.r1_memory_preferences,public.r1_personality_profiles to authenticated;
grant select,insert on public.r1_memory_audit to authenticated;
create policy "memory preference owners select" on public.r1_memory_preferences for select to authenticated using ((select auth.uid())=user_id);
create policy "memory preference owners insert" on public.r1_memory_preferences for insert to authenticated with check ((select auth.uid())=user_id);
create policy "memory preference owners update" on public.r1_memory_preferences for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy "memory preference owners delete" on public.r1_memory_preferences for delete to authenticated using ((select auth.uid())=user_id);
create policy "personality owners select" on public.r1_personality_profiles for select to authenticated using ((select auth.uid())=user_id);
create policy "personality owners insert" on public.r1_personality_profiles for insert to authenticated with check ((select auth.uid())=user_id);
create policy "personality owners update" on public.r1_personality_profiles for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy "personality owners delete" on public.r1_personality_profiles for delete to authenticated using ((select auth.uid())=user_id);
create policy "memory audit owners select" on public.r1_memory_audit for select to authenticated using ((select auth.uid())=user_id);
create policy "memory audit owners insert" on public.r1_memory_audit for insert to authenticated with check ((select auth.uid())=user_id);

create or replace function public.r1_get_memory(memory_id uuid) returns setof public.r1_memories language plpgsql security invoker set search_path='' as $$ begin update public.r1_memories set last_accessed_at=now() where id=memory_id and user_id=(select auth.uid()) and retention_state='active'; return query select * from public.r1_memories where id=memory_id and user_id=(select auth.uid()) and retention_state='active'; end $$;
create or replace function public.r1_search_memories(search_query text,requested_domains text[] default null,result_limit integer default 10) returns setof public.r1_memories language sql security invoker set search_path='' as $$ select * from public.r1_memories where user_id=(select auth.uid()) and retention_state='active' and (requested_domains is null or domain=any(requested_domains)) and (search_vector @@ websearch_to_tsquery('simple',search_query) or content ilike '%'||replace(search_query,'%','')||'%' or summary ilike '%'||replace(search_query,'%','')||'%') order by ts_rank(search_vector,websearch_to_tsquery('simple',search_query)) desc,importance desc,updated_at desc limit least(greatest(result_limit,1),50) $$;
create or replace function public.r1_match_memories(query_embedding extensions.vector(1536),match_threshold real default .72,match_count integer default 10,requested_domains text[] default null) returns setof public.r1_memories language sql security invoker set search_path='' as $$ select * from public.r1_memories where user_id=(select auth.uid()) and retention_state='active' and embedding is not null and (requested_domains is null or domain=any(requested_domains)) and embedding operator(extensions.<=>) query_embedding < 1-match_threshold order by embedding operator(extensions.<=>) query_embedding limit least(greatest(match_count,1),50) $$;
create or replace function public.r1_memory_summary(requested_domain text default null) returns text language sql security invoker set search_path='' as $$ select count(*)||' active '||coalesce(requested_domain,'total')||' memories' from public.r1_memories where user_id=(select auth.uid()) and retention_state='active' and (requested_domain is null or domain=requested_domain) $$;
create or replace function public.r1_soft_delete_memories(requested_domain text default null) returns integer language plpgsql security invoker set search_path='' as $$ declare changed integer; begin update public.r1_memories set retention_state='deleted',soft_deleted_at=now() where user_id=(select auth.uid()) and retention_state<>'deleted' and (requested_domain is null or domain=requested_domain); get diagnostics changed=row_count; return changed; end $$;
create or replace function public.r1_hard_delete_my_memories(confirmation text) returns integer language plpgsql security invoker set search_path='' as $$ declare changed integer; begin if confirmation<>'DELETE ALL MY MEMORIES' then raise exception 'confirmation mismatch'; end if; delete from public.r1_memories where user_id=(select auth.uid()); get diagnostics changed=row_count; return changed; end $$;
grant execute on function public.r1_get_memory(uuid),public.r1_search_memories(text,text[],integer),public.r1_match_memories(extensions.vector,real,integer,text[]),public.r1_memory_summary(text),public.r1_soft_delete_memories(text),public.r1_hard_delete_my_memories(text) to authenticated;
revoke all on function public.r1_get_memory(uuid),public.r1_search_memories(text,text[],integer),public.r1_match_memories(extensions.vector,real,integer,text[]),public.r1_memory_summary(text),public.r1_soft_delete_memories(text),public.r1_hard_delete_my_memories(text) from anon;
