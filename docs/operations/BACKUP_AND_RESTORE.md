# Backup and restore — BASOUL OS production database

Last verified: 2026-12-20 (repository + Supabase plan documentation review;
no production data was downloaded for this document).

## Current state

- Production project: **YOSSEUF Platform Backend** (`okghyypmkymxvtsuvdvb`),
  Supabase **Free** plan, Healthy after resume on 2026-12-20.
- Staging project `ogqdfucxwjutkpoahezn` is paused.
- **Free plan has no automated database backups and no PITR.** Supabase
  recommends regular logical exports kept off-site for Free projects.
  Free projects also pause after about a week of inactivity.
- A one-off logical production backup + isolated restore rehearsal was
  completed before the v3.1.0 release preparation (see `RELEASE_CHECKLIST.md`
  and `RELEASE_NOTES_v3.1.0.md`): schema, indexes, constraints, RLS policies,
  Auth user counts, Storage metadata and business row counts were reconciled.
  That was a point-in-time rehearsal, **not** a recurring backup. Its age
  makes it unsuitable as a current recovery point.
- Database backups (any plan) do **not** include Supabase Storage object
  files — only `storage.objects` metadata. Buckets need a separate copy.

## Risk of staying as-is

Any destructive migration, accidental deletion, or project loss has no
Supabase-side recovery point. Recovery would be limited to rebuilding the
schema from `supabase/migrations` with **no production rows**.

## Options (decision pending — owner)

### A. Upgrade the organization to Supabase Pro (recommended before production gate)

- From **US$25/month per organization**, including US$10 compute credit
  (covers one Micro project; a resumed staging project adds its own compute,
  from ~US$10/month).
- Daily automated database backups, **7-day retention**, restore from the
  dashboard; projects no longer pause for inactivity.
- PITR is a separate add-on (~US$100/month per project per 7-day window)
  and replaces daily backups; not required at current scale.
- Still does not cover Storage files; keep an off-site logical export
  (option B) at a lower frequency for portability.

### B. Scheduled logical backup via GitHub Actions (interim / complement)

- Nightly `supabase db dump` (roles + schema + data) or `pg_dump` against the
  session-pooler connection string; encrypt (e.g. age/GPG) before upload to
  private object storage with lifecycle retention (e.g. 30 days).
- Needs owner-provided secrets, stored only as GitHub Actions secrets:
  database connection string (dedicated backup role preferred),
  encryption public key, and storage credentials. **Never** commit dumps,
  connection strings, or keys to this repository, and never store dumps as
  plain workflow artifacts.
- The workflow file itself must be added by the owner (workflow edits are
  not possible through the automation connector).
- Restore must be rehearsed into an isolated PostgreSQL/Supabase project
  before this counts as a backup.

### C. Stay on Free with manual exports only

- Zero cost, but recovery depends on someone remembering to export, and
  the recovery point is only as fresh as the last manual dump. Not
  acceptable once real production users depend on the data.

## Restore procedure (logical backup)

1. Provision an isolated target (new Supabase project or local PostgreSQL);
   never restore over production as a first step.
2. Decrypt the dump offline; verify its checksum against the recorded hash.
3. Load roles, then schema, then data (`psql -v ON_ERROR_STOP=1`).
4. Reconcile: table row counts, Auth user count, RLS policies present,
   Storage metadata vs. separately copied bucket files.
5. Point a preview deployment at the restored project and smoke-test
   sign-in and core flows before any production cutover decision.

## Rules

- No production dump in git, chat, email, or unencrypted storage.
- A backup is not verified until a restore rehearsal passes; rehearse
  after any backup-method change and at least quarterly.
- Record each rehearsal (date, dump hash, target, reconciliation result)
  in `docs/operations/`.
