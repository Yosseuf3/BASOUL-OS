# Database, RLS and accounting audit

Status: PARTIAL. Production catalog, effective grants/functions/views and migration-history verification are BLOCKED. Local synthetic PostgreSQL evidence is available and must not be confused with production application. No customer records, database connection secrets or production mutation statements were requested.

## Production read-only attempts

Catalog reads used BEGIN READ ONLY ... ROLLBACK with pg_class/pg_namespace (RLS and relation options), pg_policies, information_schema.role_table_grants, pg_proc function definitions/ACL/search_path and pg_views definitions. Each timed out; list_migrations also timed out. evidence/supabase-{tables,policies,grants,functions,views,migrations}.json preserve returned errors. The advisor hibernation signal caused all database queries to stop. No attempt to reactivate, migrate or force wake followed.

The account project listing and advisor lifecycle disagree; recorded signals are preserved verbatim. Even an ACTIVE_HEALTHY label is not proof that a query connected. Production effective policy/grant inventory, SECURITY DEFINER ownership/search_path/EXECUTE, view security_invoker, exposed schemas, default privileges, storage policies and migration drift therefore have **zero verified live objects** in this audit. SQL source indexes are not a substitute.

## Requested migrations

| Migration | Source at OS 9aaa8cc6e22be2dc6abc512dfb918099d457c615 | Local actual PostgreSQL | Production application |
| --- | --- | --- | --- |
| 20261025043233_project_files_organization_correlation.sql | Present; project_files outer columns qualified in all four operations | PASS: original mismatch reproduced; corrected RLS blocks mismatch/forged owner and preserves valid CRUD | BLOCKED: ledger and definitions inaccessible |
| 20261025043328_invitation_owner_null_guard.sql | Present; IS DISTINCT FROM owner guards | PASS: outsider, viewer, member, admin, suspended and anonymous cases denied; authorized owner preserved | BLOCKED: ledger and definitions inaccessible |

Source FIXED findings are RLS-PROJECT-FILES-001 and RLS-INVITATION-001. Production blocker is DB-MIGRATIONS-001. The local runner replays foundation helpers and relevant migrations over synthetic fixture schemas, reproduces old behavior, applies both fixes twice, and asserts actual PostgreSQL RLS with current_user=authenticated and no superuser/BYPASSRLS. This validates the focused policies/functions, not every schema object. Storage folder-prefix authorization and invitation revocation audit assertions are also exercised.

## Source-level policy and privilege review

All tracked SQL files were scanned into evidence/sql-object-index.json, retaining repository/path/line and CREATE/ALTER/GRANT/REVOKE candidates (585 indexed source statements in the initial scan). Multiple historical definitions may exist; the index is not an effective catalog and cannot certify every live policy or function. OS architecture_scenes policies correlate project and organization, force RLS, deny anon and require auth.uid on writes. The scene JSON column has no graph/revision constraint: real local malformed graph persistence and concurrent lost updates are confirmed separately in evidence/scene-postgres.log.

Accounting source shifts identity/membership authority to OS canonical tables via shadow adapter helpers. Later authenticated wrappers derive app_users from auth.uid, check capabilities and place privileged implementations in private. September 27 revokes authenticated execution of legacy posting core entry points, granting service_role; September 28 similarly restricts post_credit_note_core. Public wrappers are SECURITY INVOKER; private implementations use empty search_path, and some explicitly disable row_security inside the privileged boundary. Those guards are source evidence only, not verified deployed ACLs. Source views must be reviewed with grants/security_invoker together; no production view was certified.

## Accounting invariants and concurrency

- Reversal locks purchase_invoices FOR UPDATE, rejects duplicate reversal, non-posted or allocated/paid/credited invoices, checks balanced source journal, validates organization ownership of expense/item/tax references, creates and posts a full credit note, and records linked reversal identifiers. Unique reversal credit-note/journal indexes are in source.
- Supplier payment helper also locks the purchase invoice before outstanding check and allocation insertion. That common lock can serialize this helper against reversal. It does not prove every direct allocation or posting path uses that lock. Direct allocation RLS write policy still exists; actual post_payment core body is not versioned.
- post_credit_note_core, post_payment, assert_open_period and related production foundations cannot be reconstructed fully from tracked migrations. A migration explicitly says full definitions are represented by production schema. The oldest tracked migrations already depend on pre-existing accounting tables/functions.
- Therefore balance invariants, payment/reversal races across all paths, overpayment prevention, period-close/post races, closed-period rejection, tax/inventory atomicity, draft line mutation races, idempotence and core credit-note tenant boundaries are **NOT TESTED at runtime**. ACC-SCHEMA-001 confirms incomplete source; ACC-CONCURRENCY-001 is POTENTIAL, not an exploit claim.
- The 25 passing Accounting unit tests mainly assert source shape and mobile capability rules. They do not execute financial SQL. No financial invariant PASS is reported.

## Evidence to unblock later

With naturally available, explicitly authorized read-only production access, inspect migration version/name only, effective pg_policies, relation RLS flags, view options/ACLs, function owner/security/search_path/EXECUTE and default grants. Compare normalized definitions and migration hashes to audited commits. Do not query customer rows, auth.users content, secret settings or vault contents. Restore a complete reviewed Accounting schema locally before running multi-session posting/period/credit-note tests. Do not apply migrations or reactivate a project from this report.

<!-- FINAL-AUDIT-OBSERVATIONS -->
## Completion limits

Local Docker availability was recovered and focused RLS/invitation plus scene concurrency tests completed. This did not unblock production metadata. Full production RLS, grants, SECURITY DEFINER functions, view ownership/security_invoker, tenant boundaries and migration drift remain BLOCKED rather than PASS. No production database was reactivated. Python/CAD dependency advisory scanning is separately BLOCKED; it does not affect the recorded PostgreSQL assertions.
