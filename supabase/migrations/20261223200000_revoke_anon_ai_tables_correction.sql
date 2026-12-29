-- BASOUL OS grants hardening correction (2026-12-23).
--
-- Correction to 20261223190000_revoke_excess_privileges.sql, which is
-- already applied in production and must not be edited. Its step 2
-- targeted ai_assistant_usage, ai_knowledge, ai_logs and ai_settings,
-- but live verification during the manual apply (2026-12-23) showed
-- those four tables do not exist in production, so that step was a
-- no-op (guarded by to_regclass). The four actual legacy ai_* tables
-- holding anon SELECT were ai_memories, ai_messages,
-- ai_personality_profiles and ai_sessions.
--
-- With the owner's explicit approval, all anon/public privileges on
-- those four actual tables were revoked manually in production on
-- 2026-12-23, outside the merged migration file, and verified
-- afterwards: anon SELECT false on all four, excess-privilege counts
-- zero for anon and authenticated, site healthy. Production is
-- already closed; this follow-up migration makes the repository match
-- what was applied, so a fresh database or a future re-apply reaches
-- the same state.
--
-- Code check (2026-12-23): none of the four actual tables appears
-- anywhere in this repository (no table definition, no query, no
-- public/anon path reads them), so revoking anon breaks no known
-- legitimate path. Authenticated DML (RLS-gated) is left untouched.
-- If a future feature needs anon access, grant it explicitly in its
-- own migration with an "anon-grant-justified:" comment (enforced by
-- tests/views-grants-guard.test.mjs).
--
-- Idempotent. Apply manually in production and verify afterwards
-- (the GitHub integration may skip migrations silently); on the
-- current production database this is expected to be a no-op.

do $$
declare
  t text;
begin
  foreach t in array array[
    'ai_memories',
    'ai_messages',
    'ai_personality_profiles',
    'ai_sessions'
  ]
  loop
    if to_regclass('public.' || t) is not null then
      execute format('revoke all on public.%I from anon, public', t);
    else
      raise notice 'revoke_anon_ai_tables_correction: public.% does not exist, skipped', t;
    end if;
  end loop;
end $$;
