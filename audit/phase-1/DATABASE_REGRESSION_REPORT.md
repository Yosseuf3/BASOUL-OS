# Database regression

Phase 1 source remediation only. Status: PARTIAL. No push, PR, deployment, production SQL, database wake, credential rotation, store submission, paid build or purchase. Findings are tied to exact baseline lines; resulting commit/file hashes and full patches provide final-source locations.

BAS-RLS-INVITATION-001 and BAS-RLS-PROJECT-FILES-001 are RETAINED_SOURCE_FIXED_PRODUCTION_UNVERIFIED. BAS-DB-MIGRATIONS-001 is BLOCKED. Both canonical migration files remain byte-identical:

- 20261025043233_project_files_organization_correlation.sql
- 20261025043328_invitation_owner_null_guard.sql

The repository test-project-files-rls script ran against a disposable, network-isolated local PostgreSQL container. Authenticated roles have no BYPASSRLS. Owner/admin/member/viewer/nonmember/suspended and anonymous cases, outer organization/project mismatches, invitation rejection SQLSTATE 42501, valid owner/revoke and forced RLS are exercised. Exit 0 and SQL transcript: evidence/database-regression.log and database-regression-exit.txt. Reapplying migrations in the local harness is not production application.

No production SQL or metadata query was issued in P1. Previously hibernated production project was not awakened. Effective policies, grants, SECURITY DEFINER function definitions and migration ledger in production remain unverified. Acceptance requires naturally available, separately authorized read-only metadata evidence for both migration versions and exact effective definitions. No duplicate migration or schema edits. Accounting posting/reversal concurrency redesign and other phases remain outside P1 implementation.
