# BASOUL Accounting canonical tenant validation decision

Date: 2026-08-31

Non-Production validation has reached the compatibility-adapter gate. The database adapter, bidirectional authorization isolation, explicit canonical resolver, rollback reference and CI contract tests are all present on this branch.

Production remains intentionally blocked. The remaining owner decisions are documented in issue #71 and `docs/ACCOUNTING_CANONICAL_TENANT_MIGRATION.md`, including unresolved Production organization/user mapping and the canonical treatment of the legacy `accountant` capability.

No Production Supabase/Auth/RLS mutation is authorized by this record.
