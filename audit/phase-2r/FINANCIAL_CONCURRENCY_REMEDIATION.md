# Financial concurrency remediation

STATUS: PARTIAL. Current authoritative accounting schema is BLOCKED. All database execution in this phase used a fresh network-isolated historical fixture with synthetic data. No current production schema clone was obtained; no financial SQL correction, new migration or production database request was made.

Remediation gate: current definitions must be verified before a financial correction is implemented. This gate is unsatisfied. No post_payment, credit-note, allocation-validator, period-close or posting function was fabricated, replaced or wrapped. The source commit expands diagnostic coverage only.

Required locking/financial invariants:

- A committed reversal excludes all new allocations to that invoice. A check performed before waiting for a conflicting lock is insufficient; validate the latest committed state after the common serialization boundary.
- New payment allocations cannot exceed the valid outstanding balance under the approved credit/payment semantics. Do not invent a universal nonnegative-balance constraint that changes approved refunds/credit behavior.
- Invoice, allocation, posting, VAT, stock, document status and audit effects must remain atomic and consistent under competing sessions. All writable paths, including direct insert/update/delete and privileged routines, need review against current definitions.
- Database-bound authorization and same-organization parent/target correlation are mandatory. Service privileges are not a substitute for tenant enforcement.
- All writers must use an agreed compatible lock order, derived from the verified current call graph; no replacement lock hierarchy is guessed here.

| Required category | Historical diagnostic | Current-schema clone |
| --- | --- | --- |
| Allocation versus reversal | PASS_HISTORICAL_MODEL | NOT_TESTED; AUTHORITATIVE_SCHEMA_BLOCKED |
| Reversal versus allocation | FAIL_HISTORICAL_MODEL | NOT_TESTED; AUTHORITATIVE_SCHEMA_BLOCKED |
| Double payment | PASS_HISTORICAL_MODEL | NOT_TESTED; AUTHORITATIVE_SCHEMA_BLOCKED |
| Double reversal | PASS_HISTORICAL_MODEL | NOT_TESTED; AUTHORITATIVE_SCHEMA_BLOCKED |
| Period close versus posting | PASS_HISTORICAL_MODEL | NOT_TESTED; AUTHORITATIVE_SCHEMA_BLOCKED |
| Posting versus period close | FAIL_HISTORICAL_MODEL | NOT_TESTED; AUTHORITATIVE_SCHEMA_BLOCKED |
| Cross-tenant allocation | PASS_HISTORICAL_MODEL | NOT_TESTED; AUTHORITATIVE_SCHEMA_BLOCKED |
| Duplicate posting | PASS_HISTORICAL_MODEL | NOT_TESTED; AUTHORITATIVE_SCHEMA_BLOCKED |

Historical direct allocation/reversal observation: reversal holds the invoice lock; a competing direct allocation validates against the old state, waits, then proceeds after reversal commits. Both commit, leaving paid=115, credited=115, outstanding=-115 against a 115 invoice. The opposite direct-allocation-first schedule serializes and reversal rejects. Helper payment/reversal schedules also pass. This is a reproduced historical-model defect, not a current-schema reproduction.

Barrier evidence observes PgSleep and Lock waits in independent READ COMMITTED sessions; exact SQL/exits/observations are in historical-concurrency/transcripts.json and results.json. Six invoice/payment/reversal race schedules pass; reversal-before-direct-allocation fails. These finite schedules are not stress-test proof.

BAS-ACC-CONCURRENCY-001 remains BLOCKED_CURRENT_SCHEMA with a confirmed historical failure. Obtain verified current function/trigger/ACL/index definitions and construct a schema-only local clone before selecting or regression-testing a financial correction.
