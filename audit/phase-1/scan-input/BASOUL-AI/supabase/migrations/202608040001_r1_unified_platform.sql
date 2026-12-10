-- YOSSEUF R1 unified Platform Backend. Additive and rollback-safe.
create extension if not exists pgcrypto with schema extensions;
create extension if not exists vector with schema extensions;

create table public.r1_organizations (
  id uuid primary key default extensions.gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 120),
  created_at timestamptz not null default now()
);
create table public.r1_organization_memberships (
  organization_id uuid not null references public.r1_organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','admin','member')),
  status text not null default 'active' check (status in ('active','suspended')),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (organization_id,user_id)
);
create unique index r1_one_default_membership_per_user_idx on public.r1_organization_memberships(user_id) where is_default and status='active';
create index r1_membership_user_active_idx on public.r1_organization_memberships(user_id,organization_id) where status='active';

alter table public.r1_organizations enable row level security;
alter table public.r1_organization_memberships enable row level security;
create policy "r1 members view organizations" on public.r1_organizations for select to authenticated using (
  (select auth.uid()) is not null and exists(select 1 from public.r1_organization_memberships m where m.organization_id=id and m.user_id=(select auth.uid()) and m.status='active')
);
create policy "r1 users view own memberships" on public.r1_organization_memberships for select to authenticated using ((select auth.uid()) is not null and user_id=(select auth.uid()));

create function public.r1_current_organization_id() returns uuid language sql stable security invoker set search_path='' as $$
  select organization_id from public.r1_organization_memberships
  where user_id=(select auth.uid()) and status='active'
  order by is_default desc,created_at,organization_id limit 1
$$;

create table public.r1_memories (
  id uuid primary key default extensions.gen_random_uuid(),
  organization_id uuid not null default public.r1_current_organization_id() references public.r1_organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  domain text not null check (domain in ('conversation','project','decision','preference','person','ecosystem_event','goal','routine')),
  content text not null check (length(content) between 1 and 12000), summary text not null default '' check (length(summary)<=500),
  source text not null, source_reference text, confidence real not null default 1 check(confidence between 0 and 1),
  importance smallint not null default 3 check(importance between 1 and 5), tags text[] not null default '{}',
  retention_state text not null default 'active' check(retention_state in ('active','expired','deleted')),
  expires_at timestamptz, soft_deleted_at timestamptz, created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(), last_accessed_at timestamptz not null default now(),
  embedding extensions.vector(1536), search_vector tsvector generated always as (to_tsvector('simple',content)) stored
);
create table public.r1_memory_preferences (
  organization_id uuid not null default public.r1_current_organization_id() references public.r1_organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade, memory_enabled boolean not null default true,
  private_sessions_default boolean not null default false, category_rules jsonb not null default '{}',
  retention_days integer check(retention_days between 1 and 3650), updated_at timestamptz not null default now(),
  primary key(organization_id,user_id)
);
create table public.r1_personality_profiles (
  organization_id uuid not null default public.r1_current_organization_id() references public.r1_organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade, schema_version integer not null default 1,
  profile_version text not null default '1.0.0', mode text not null default 'companion' check(mode in ('companion','executive','engineering','creative','research','quiet')),
  preferences jsonb not null default '{}', updated_at timestamptz not null default now(), primary key(organization_id,user_id)
);
create table public.r1_memory_audit (
  id uuid primary key default extensions.gen_random_uuid(), organization_id uuid not null default public.r1_current_organization_id() references public.r1_organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade, memory_id uuid references public.r1_memories(id) on delete set null,
  action text not null check(action in ('proposed','accepted','edited','rejected','retrieved','forgotten','exported','expired','hard_deleted')),
  reason text, metadata jsonb not null default '{}', created_at timestamptz not null default now()
);
create index r1_memories_org_user_domain_idx on public.r1_memories(organization_id,user_id,domain,retention_state);
create index r1_memories_user_id_idx on public.r1_memories(user_id);
create index r1_memories_search_idx on public.r1_memories using gin(search_vector);
create index r1_memories_expiry_idx on public.r1_memories(expires_at) where retention_state='active';
create index r1_memories_recent_idx on public.r1_memories(organization_id,user_id,last_accessed_at desc) where retention_state='active';
create index r1_memories_importance_idx on public.r1_memories(organization_id,user_id,importance desc) where retention_state='active';
create index r1_memories_embedding_idx on public.r1_memories using hnsw(embedding vector_cosine_ops) where retention_state='active';
create index r1_memory_audit_org_user_created_idx on public.r1_memory_audit(organization_id,user_id,created_at desc);
create index r1_memory_audit_user_id_idx on public.r1_memory_audit(user_id);
create index r1_memory_audit_memory_id_idx on public.r1_memory_audit(memory_id);
create index r1_memory_preferences_user_id_idx on public.r1_memory_preferences(user_id);
create index r1_personality_profiles_user_id_idx on public.r1_personality_profiles(user_id);

alter table public.r1_memories enable row level security;
alter table public.r1_memory_preferences enable row level security;
alter table public.r1_personality_profiles enable row level security;
alter table public.r1_memory_audit enable row level security;

create function public.r1_has_organization_access(target_organization_id uuid,target_user_id uuid) returns boolean language sql stable security invoker set search_path='' as $$
  select (select auth.uid()) is not null and target_user_id=(select auth.uid()) and exists(
    select 1 from public.r1_organization_memberships m where m.organization_id=target_organization_id and m.user_id=(select auth.uid()) and m.status='active')
$$;
create policy "r1 memory tenant select" on public.r1_memories for select to authenticated using(public.r1_has_organization_access(organization_id,user_id));
create policy "r1 memory tenant insert" on public.r1_memories for insert to authenticated with check(public.r1_has_organization_access(organization_id,user_id));
create policy "r1 memory tenant update" on public.r1_memories for update to authenticated using(public.r1_has_organization_access(organization_id,user_id)) with check(public.r1_has_organization_access(organization_id,user_id));
create policy "r1 memory tenant delete" on public.r1_memories for delete to authenticated using(public.r1_has_organization_access(organization_id,user_id));
create policy "r1 preferences tenant all" on public.r1_memory_preferences for all to authenticated using(public.r1_has_organization_access(organization_id,user_id)) with check(public.r1_has_organization_access(organization_id,user_id));
create policy "r1 personality tenant all" on public.r1_personality_profiles for all to authenticated using(public.r1_has_organization_access(organization_id,user_id)) with check(public.r1_has_organization_access(organization_id,user_id));
create policy "r1 audit tenant select" on public.r1_memory_audit for select to authenticated using(public.r1_has_organization_access(organization_id,user_id));
create policy "r1 audit tenant insert" on public.r1_memory_audit for insert to authenticated with check(public.r1_has_organization_access(organization_id,user_id));

create function public.r1_touch_memory_updated_at() returns trigger language plpgsql security invoker set search_path='' as $$begin new.updated_at=now();return new;end$$;
create trigger r1_memories_touch before update on public.r1_memories for each row execute function public.r1_touch_memory_updated_at();
create function public.r1_get_memory(memory_id uuid) returns setof public.r1_memories language plpgsql security invoker set search_path='' as $$begin update public.r1_memories set last_accessed_at=now() where id=memory_id and user_id=(select auth.uid()) and organization_id=public.r1_current_organization_id() and retention_state='active';return query select * from public.r1_memories where id=memory_id and user_id=(select auth.uid()) and organization_id=public.r1_current_organization_id() and retention_state='active';end$$;
create function public.r1_search_memories(search_query text,requested_domains text[] default null,result_limit integer default 10) returns setof public.r1_memories language sql security invoker set search_path='' as $$select * from public.r1_memories where user_id=(select auth.uid()) and organization_id=public.r1_current_organization_id() and retention_state='active' and(requested_domains is null or domain=any(requested_domains)) and(search_vector@@websearch_to_tsquery('simple',search_query) or content ilike '%'||replace(search_query,'%','')||'%' or summary ilike '%'||replace(search_query,'%','')||'%') order by ts_rank(search_vector,websearch_to_tsquery('simple',search_query)) desc,importance desc,updated_at desc limit least(greatest(result_limit,1),50)$$;
create function public.r1_match_memories(query_embedding extensions.vector(1536),match_threshold real default .72,match_count integer default 10,requested_domains text[] default null) returns setof public.r1_memories language sql security invoker set search_path='' as $$select * from public.r1_memories where user_id=(select auth.uid()) and organization_id=public.r1_current_organization_id() and retention_state='active' and embedding is not null and(requested_domains is null or domain=any(requested_domains)) and embedding operator(extensions.<=>) query_embedding<1-match_threshold order by embedding operator(extensions.<=>) query_embedding limit least(greatest(match_count,1),50)$$;
create function public.r1_memory_summary(requested_domain text default null) returns text language sql security invoker set search_path='' as $$select count(*)||' active '||coalesce(requested_domain,'total')||' memories' from public.r1_memories where user_id=(select auth.uid()) and organization_id=public.r1_current_organization_id() and retention_state='active' and(requested_domain is null or domain=requested_domain)$$;
create function public.r1_soft_delete_memories(requested_domain text default null) returns integer language plpgsql security invoker set search_path='' as $$declare changed integer;begin update public.r1_memories set retention_state='deleted',soft_deleted_at=now() where user_id=(select auth.uid()) and organization_id=public.r1_current_organization_id() and retention_state<>'deleted' and(requested_domain is null or domain=requested_domain);get diagnostics changed=row_count;return changed;end$$;
create function public.r1_hard_delete_my_memories(confirmation text) returns integer language plpgsql security invoker set search_path='' as $$declare changed integer;begin if confirmation<>'DELETE ALL MY MEMORIES' then raise exception 'confirmation mismatch';end if;delete from public.r1_memories where user_id=(select auth.uid()) and organization_id=public.r1_current_organization_id();get diagnostics changed=row_count;return changed;end$$;
create function public.r1_expire_memories(cutoff timestamptz) returns integer language plpgsql security invoker set search_path='' as $$declare changed integer;begin update public.r1_memories set retention_state='expired' where user_id=(select auth.uid()) and organization_id=public.r1_current_organization_id() and retention_state='active' and expires_at<=cutoff;get diagnostics changed=row_count;return changed;end$$;
create function public.r1_consolidate_memories(target_user_id uuid) returns integer language plpgsql security invoker set search_path='' as $$declare changed integer;begin if target_user_id<>(select auth.uid()) then raise exception 'not authorized';end if;with ranked as(select id,row_number() over(partition by domain,lower(trim(content)) order by importance desc,created_at desc) n from public.r1_memories where user_id=target_user_id and organization_id=public.r1_current_organization_id() and retention_state='active') update public.r1_memories m set retention_state='deleted',soft_deleted_at=now() from ranked r where m.id=r.id and r.n>1;get diagnostics changed=row_count;return changed;end$$;

revoke all on public.r1_organizations,public.r1_organization_memberships,public.r1_memories,public.r1_memory_preferences,public.r1_personality_profiles,public.r1_memory_audit from anon,authenticated;
grant select on public.r1_organizations,public.r1_organization_memberships to authenticated;
grant select,insert,update,delete on public.r1_memories,public.r1_memory_preferences,public.r1_personality_profiles to authenticated;
grant select,insert on public.r1_memory_audit to authenticated;
grant all on public.r1_organizations,public.r1_organization_memberships,public.r1_memories,public.r1_memory_preferences,public.r1_personality_profiles,public.r1_memory_audit to service_role;
revoke all on function public.r1_touch_memory_updated_at(),public.r1_current_organization_id(),public.r1_has_organization_access(uuid,uuid) from public,anon;
grant execute on function public.r1_current_organization_id(),public.r1_has_organization_access(uuid,uuid),public.r1_get_memory(uuid),public.r1_search_memories(text,text[],integer),public.r1_match_memories(extensions.vector,real,integer,text[]),public.r1_memory_summary(text),public.r1_soft_delete_memories(text),public.r1_hard_delete_my_memories(text),public.r1_expire_memories(timestamptz),public.r1_consolidate_memories(uuid) to authenticated;
revoke all on function public.r1_get_memory(uuid),public.r1_search_memories(text,text[],integer),public.r1_match_memories(extensions.vector,real,integer,text[]),public.r1_memory_summary(text),public.r1_soft_delete_memories(text),public.r1_hard_delete_my_memories(text),public.r1_expire_memories(timestamptz),public.r1_consolidate_memories(uuid) from anon;
