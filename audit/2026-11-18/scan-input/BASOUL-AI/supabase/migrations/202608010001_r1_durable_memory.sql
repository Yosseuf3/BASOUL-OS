create extension if not exists pgcrypto with schema extensions;

create table public.r1_memories (
  id uuid primary key default extensions.gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('conversation','project','decision','preference','person','ecosystem_event')),
  content text not null check (length(content) between 1 and 12000),
  source text not null,
  confidence real not null default 1 check (confidence between 0 and 1),
  importance smallint not null default 3 check (importance between 1 and 5),
  tags text[] not null default '{}',
  retention_state text not null default 'active' check (retention_state in ('active','expired','deleted')),
  expires_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  search_vector tsvector generated always as (to_tsvector('simple', content)) stored
);
create index r1_memories_user_kind_idx on public.r1_memories(user_id, kind, retention_state);
create index r1_memories_search_idx on public.r1_memories using gin(search_vector);
create index r1_memories_expiry_idx on public.r1_memories(expires_at) where retention_state = 'active';
alter table public.r1_memories enable row level security;
grant select, insert, update, delete on public.r1_memories to authenticated;
create policy "r1 memory owners select" on public.r1_memories for select to authenticated using ((select auth.uid()) = user_id);
create policy "r1 memory owners insert" on public.r1_memories for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "r1 memory owners update" on public.r1_memories for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "r1 memory owners delete" on public.r1_memories for delete to authenticated using ((select auth.uid()) = user_id);

create function public.r1_touch_memory_updated_at() returns trigger language plpgsql security invoker set search_path = '' as $$ begin new.updated_at = now(); return new; end $$;
create trigger r1_memories_touch before update on public.r1_memories for each row execute function public.r1_touch_memory_updated_at();
revoke execute on function public.r1_touch_memory_updated_at() from public, anon, authenticated;

create function public.r1_expire_memories(cutoff timestamptz) returns integer language plpgsql security invoker set search_path = '' as $$ declare changed integer; begin update public.r1_memories set retention_state='expired' where user_id=(select auth.uid()) and retention_state='active' and expires_at <= cutoff; get diagnostics changed = row_count; return changed; end $$;
grant execute on function public.r1_expire_memories(timestamptz) to authenticated;

create function public.r1_consolidate_memories(target_user_id uuid) returns integer language plpgsql security invoker set search_path = '' as $$ declare changed integer; begin if target_user_id <> (select auth.uid()) then raise exception 'not authorized'; end if; with ranked as (select id,row_number() over(partition by kind,lower(trim(content)) order by importance desc,created_at desc) n from public.r1_memories where user_id=target_user_id and retention_state='active') update public.r1_memories m set retention_state='deleted',deleted_at=now() from ranked r where m.id=r.id and r.n>1; get diagnostics changed = row_count; return changed; end $$;
grant execute on function public.r1_consolidate_memories(uuid) to authenticated;
