# Remaining blockers

| ID | Disposition | What is missing |
| --- | --- | --- |
| BAS-ACC-SCHEMA-001 | BLOCKED_CURRENT_AUTHORITATIVE_SCHEMA | Canonical-only replay fails missing public.organizations. Eleven of twelve missing migration-tree routine definitions have historical candidates; save_purchase_invoice_draft has none in available sources. Historical candidate is not approved current core. Routine-ACL renderer omission repaired in the historical fixture only. |
| BAS-QUALITY-COVERAGE-001 | PARTIAL_HISTORICAL_RUNTIME_COVERAGE | Added real PostgreSQL authorization and financial/concurrency tests: final 37/39 pass, two unresolved failures. Original 25 source regressions still pass. Complete current-schema acceptance cannot be established. |
| BAS-ACC-CONCURRENCY-001 | BLOCKED_CURRENT_CORE; CONFIRMED_HISTORICAL_MODEL_FAILURE | Five helper/double-post schedules serialize correctly. Direct allocation racing reversal succeeds twice and produces paid=115, credited=115, outstanding=-115. Core allocation validator/post_payment definitions lack reviewed current production authority; no financial-body rewrite invented. |
| BAS-P2-PERIOD-SERIALIZATION-001 | BLOCKED_AUTHORITY_AND_PERIOD_CLOSE_CONTRACT | Authoritative assert_open_period/period-close definitions and approved commit-order contract |

Twelve routines lack current production-migration authority: eleven have historical candidate bodies, public.save_purchase_invoice_draft has no definition in available canonical/history candidates. Canonical-only reconstruction remains blocked. The rendered historical ACL defect is fixed in the test fixture; it does not close production authority.

Direct allocation/reversal concurrency is still a demonstrated historical-model integrity failure. The guarded supplier helper is safe under tested schedules; this does not cover all write paths. Production state, metadata drift, effective grants and database hibernation status were not refreshed through any wake-sensitive query. Do not promote historical core definitions, apply SQL or deploy these source guards without engineering review of effective current definitions.
