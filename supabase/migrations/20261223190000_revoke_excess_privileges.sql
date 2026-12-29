-- BASOUL OS grants hardening (2026-12-23).
--
-- Live read-only evidence from production (YOSSEUF Platform Backend,
-- 2026-12-23): anon held TRUNCATE/REFERENCES/TRIGGER and SELECT on
-- ai_assistant_usage, ai_knowledge, ai_logs and ai_settings;
-- authenticated held TRUNCATE/REFERENCES/TRIGGER on 21 public tables;
-- there are no public views. Signups are closed.
--
-- Code check (2026-12-23): the four ai_* tables do not appear anywhere in
-- this repository (no table definition, no query, no public/anon path
-- reads them), and no migration grants anything to anon or creates a
-- view. They are legacy production-only tables, so revoking anon on them
-- breaks no known legitimate path. If a future feature needs anon access,
-- grant it explicitly in its own migration with an
-- "anon-grant-justified:" comment (enforced by
-- tests/views-grants-guard.test.mjs).
--
-- PostgREST does not expose TRUNCATE and neither role has direct SQL
-- access, so this is defense-in-depth / least privilege, not a known
-- data-exposure path; RLS still governs what authenticated can see.
-- Clients only ever need SELECT/INSERT/UPDATE/DELETE (gated by RLS) or
-- RPC EXECUTE, which this migration does not touch.
--
-- Idempotent. Apply manually in production and verify afterwards
-- (the GitHub integration may skip migrations silently).

-- 1. Excess privileges that bypass RLS, on every existing public
--    table/view (including partitioned and materialized).
do $$
declare
  r record;
begin
  for r in
    select c.relname
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind in ('r', 'p', 'v', 'm')
  loop
    execute format(
      'revoke references, trigger, truncate on public.%I from anon, authenticated, public',
      r.relname
    );
  end loop;
end $$;

-- 2. The four legacy ai_* tables: anon gets nothing at all.
--    Authenticated DML (RLS-gated) is left untouched.
do $$
declare
  t text;
begin
  foreach t in array array[
    'ai_assistant_usage',
    'ai_knowledge',
    'ai_logs',
    'ai_settings'
  ]
  loop
    if to_regclass('public.' || t) is not null then
      execute format('revoke all on public.%I from anon, public', t);
    end if;
  end loop;
end $$;

-- 3. Any public view that exists in production (none known today) must
--    run with the caller's rights so RLS applies, never the owner's.
do $$
declare
  r record;
begin
  for r in
    select c.relname
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind = 'v'
  loop
    execute format(
      'alter view public.%I set (security_invoker = true)',
      r.relname
    );
  end loop;
end $$;

-- 4. Future tables/views created by the migration role must not
--    re-acquire the excess grants, and must not be anon-readable by
--    default: an explicit, justified grant is required instead.
alter default privileges in schema public
  revoke references, trigger, truncate on tables from anon, authenticated, public;
alter default privileges in schema public
  revoke all on tables from anon;
