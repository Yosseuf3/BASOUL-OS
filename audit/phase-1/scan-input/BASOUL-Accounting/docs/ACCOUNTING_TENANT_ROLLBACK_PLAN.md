# BASOUL Accounting tenant migration rollback plan

Status: required before any Production write  
Migration classification: C — manual mapping required

## Rollback readiness

Design readiness: **PASS**. Execution readiness: **BLOCKED** until the manual mapping and a tested migration bundle are approved.

## Required pre-migration evidence

Before the first Production mutation, store an encrypted, access-controlled snapshot containing:

- database backup or point-in-time recovery marker;
- schema-only dump and ordered migration list;
- exact definitions and grants for all 135 RLS policies and every public/private authorization function;
- trigger definitions, including `on_auth_user_created`;
- exact counts by organization for every direct and indirect tenant-scoped table;
- legacy-to-canonical user and organization mapping signed off by the owner;
- hashes/checksums for immutable financial, tax, ZATCA and audit fields;
- deployed application SHA, Vercel deployment ID and environment-variable inventory by name only.

Backups must be restored and validated in an isolated environment before approval. A backup that has not been test-restored is not a rollback plan.

## Compatibility strategy

1. Do not drop `app_users`, `organization_users`, `roles`, `user_roles`, legacy `organizations`, invitations or functions during initial cutover.
2. Preserve legacy IDs in immutable mapping records.
3. Introduce canonical references additively, then dual-read in shadow mode.
4. Keep legacy authorization available behind a release-controlled resolver switch during the observation window.
5. Never dual-write financial documents to two organization IDs. One transaction must have one authoritative tenant key.

## Rollback triggers

Rollback immediately if any of the following occurs:

- a tenant-scoped row has zero or multiple canonical mappings;
- cross-tenant read returns a row or cross-tenant write succeeds;
- a legitimate active member loses access unexpectedly;
- owner/admin/member/viewer behavior differs from the approved matrix;
- invoice, journal, payment, VAT, ZATCA, audit or numbering checksums change;
- RLS returns a different organization set than the compatibility comparison;
- onboarding or invitation creates identity/membership outside BASOUL OS;
- error rates or authorization failures exceed the approved threshold.

## Partial-migration detection

Run a reconciliation query after every batch and before application cutover:

- legacy organizations without canonical mapping = 0;
- canonical mappings with more than one legacy organization = 0 unless explicitly approved as a merge;
- domain rows without a canonical organization = 0;
- domain rows whose legacy and canonical mapping disagree = 0;
- active legacy users without the approved canonical identity = 0;
- policy definitions not matching the approved fingerprint = 0;
- immutable financial checksum differences = 0.

Tag every migration batch with an audit identifier and record its row count. Do not advance when any assertion fails.

## Rollback sequence

1. Stop new Accounting writes and disable onboarding/invitation entry points without changing BASOUL OS.
2. Roll the Vercel production deployment back to the exact pre-cutover SHA and resolver configuration.
3. Restore the approved legacy RLS policy and helper-function definitions transactionally.
4. Restore the legacy resolver as effective authority; keep canonical mapping columns/tables present but unused.
5. If additive backfill rows are incorrect, delete only rows carrying the migration audit identifier, after reconciling counts. Never delete accounting-domain records.
6. If any legacy tenant key was overwritten, restore the affected columns from the preflight mapping snapshot in a single transaction and verify foreign keys.
7. Re-run bidirectional tenant-isolation tests and the full accounting regression suite.
8. Reopen writes only when protected counts, checksums, policies and live access match the preflight baseline.

## Schema and policy rollback

- Additive nullable columns and compatibility mapping tables may remain after rollback; they must be ignored by the legacy application and excluded from authority decisions.
- Do not drop new columns under incident pressure.
- Policy rollback uses captured definitions, not handwritten approximations.
- Function rollback restores both private `SECURITY DEFINER` helpers and their public invoker wrappers, including grants and fixed search paths.
- Restore the auth trigger only if it was explicitly changed in the approved migration.

## Data restoration boundaries

Never restore an entire Production database over newer legitimate accounting activity without an owner-approved recovery-point decision. Prefer transactional reversal of migration-owned metadata. If financial rows changed, stop and use point-in-time recovery into an isolated database for row-level reconciliation before any Production correction.

## Exit from compatibility

Legacy authority may be deprecated only after:

- at least one monitored release with zero reconciliation drift;
- live A/B isolation and RBAC pass;
- accounting and ZATCA regression pass;
- no fallback use in logs;
- owner approval of final mappings;
- a fresh rollback checkpoint.

