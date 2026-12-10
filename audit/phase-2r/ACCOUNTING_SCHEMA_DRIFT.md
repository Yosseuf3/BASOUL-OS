# Accounting schema drift

STATUS: PARTIAL. Current authoritative accounting schema is BLOCKED. All database execution in this phase used a fresh network-isolated historical fixture with synthetic data. No current production schema clone was obtained; no financial SQL correction, new migration or production database request was made.

Current production drift cannot be computed: no effective current schema or ledger was collected. No historical export has been relabelled current. Migration checksum availability in the paused database is unknown.

All 34 version-controlled migrations, including the two Phase 2 authorization guards, remain byte-identical to the new worktree baseline. The guards have not been applied to production and their production preconditions/effective policy/function matches remain unverified. The 12 core-routine authority gaps are retained; current resolutions are 0.

The Phase 2 historical comparison remains the only executable model: 45-table/57-function captured metadata, extended by later canonical migrations to 47 tables, 88 functions, 146 policies, 22 triggers and 12 views. The captured routine ACL projection restores the 219 captured grants omitted by the historical SQL renderer. That test-fidelity correction is preserved, not promoted to production.

Known prior comparison: 44 captured migration versions lacked matching filenames and 26 filenames lacked exact captured versions. These include timestamp/name differences and P2 files; they do not establish unapplied production migrations. No migration history was renamed, reconstructed by guesswork or modified.

Phase 2R source delta consists only of tests/accounting-db/runner.mjs, its README, and the explicit period-close contract document. Runtime financial definitions and dependency graph are unchanged. Evidence: phase2-input-validation.json, missing-routine-reconciliation.json, baseline.json, final-integrity.json and SOURCE_CHANGE_MANIFEST.json.
