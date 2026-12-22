# Backup and restore — BASOUL OS production database

Last verified: 2026-12-21 (implemented system + restore-drill result;
no production data was downloaded for this document).

## Current state — implemented, not an option list

- Production project: **YOSSEUF Platform Backend** (`okghyypmkymxvtsuvdvb`),
  Supabase **Free** plan by owner decision (2026-12-20: stay on Free;
  revisit at production opening and after the first month of real use,
  plan stage D4 — judged on pause risk and usage, never on revenue).
  Healthy after resume on 2026-12-20; it had been paused 2026-12-16–20.
  Staging project `ogqdfucxwjutkpoahezn` is paused (Free active-project
  limit).
- **Free plan has no automated database backups and no PITR**, and Free
  projects pause after about a week of inactivity. That gap is covered
  by the external encrypted backup below — which also covers Storage
  files and Auth data that Supabase database backups alone would not.
- **Daily encrypted backup is live**: GitHub Actions
  (`.github/workflows/supabase-backup.yml`, 05:15 Asia/Riyadh) runs
  `scripts/backup.sh`, encrypts the archive, and pushes it to the
  private repository `Yosseuf3/basoul-os-backups`. First backup
  verified 2026-12-20. A failure opens a GitHub issue
  (`Supabase backup FAILED <date>`); handling is Runbook E in
  `INCIDENT_RUNBOOKS.md`.
- **Monthly isolated restore drill is live**
  (`.github/workflows/restore-drill.yml` + `scripts/restore-drill.sh`).
  The 2026-12-21 drill **passed** against an isolated target:
  19 tables, 4 auth users, 6 storage objects reconciled. Record every
  drill's counts in `OPERATIONS_EVIDENCE.md`.
- The account-deletion purge runs at the end of the same daily job,
  after the archive is pushed, so a fresh backup always precedes any
  purge (`ACCOUNT_TRUST_SUPPORT.md`). Safe test 2026-12-21:
  `PURGE_OK executed=0`.
- Secrets live only as GitHub Actions secrets / the owner's password
  manager. Never commit dumps, connection strings, passphrases, or
  keys to any repository, and never store dumps as plain workflow
  artifacts. This document intentionally contains no secret values.

## Residual risk (stated, not hidden)

- Recovery point is at most ~24 hours old (daily backup); there is no
  PITR. A destructive event just before the next backup can lose a
  day of writes. Accepted for free operation; revisited with the
  Free/Pro decision.
- A paused Free project fails both the product and the backup job
  until resumed by the owner (Runbook B). External uptime monitoring
  (`MONITORING_AND_ALERTS.md`) is the detector that closes this gap;
  until it is configured, detection depends on the backup-failure
  issue and user reports.
- Supabase Pro (from US$25/month per organization, daily backups with
  7-day retention, no inactivity pause) remains the documented
  alternative if pause risk or usage outgrows Free. Even then the
  external encrypted backup stays, because database backups do not
  include Storage object files. No upgrade is authorised by this
  document.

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
- A backup is not verified until a restore rehearsal passes; the
  monthly drill is the standing rehearsal, and any backup-method
  change requires an extra passing drill before it counts.
- Record each drill (date, target, table/auth/storage counts, result)
  in `OPERATIONS_EVIDENCE.md`. Two consecutive missed daily backups or
  a failed drill means recovery capability is unproven until a drill
  passes again (Runbook E).
