# Phase 2R period-close contract

The approved Phase 2R requirement is:

> No transaction may commit a new posting into a period after its closure has committed.

The decision point is database COMMIT, not request arrival, transaction start,
the first period check, or a client response. The contract applies to every
posting entry point and direct writable path. Journal, VAT, inventory, document
status and audit effects must commit atomically or roll back together.

For a period that has closed and has not subsequently been explicitly reopened:

- Posting that wins the synchronization boundary must commit before closure can
  commit. Closure must drain or otherwise exclude such in-flight postings.
- Closure that wins must prevent a later posting commit. That posting must wait
  and revalidate, then reject or roll back once committed closure is visible.
- An uncommitted close may overlap a posting that commits first. This ordering
  alone is not a contract violation. A test must record actual commit ordering.
- A posting that started before closure is not grandfathered into a later commit.
- No provisional journal, VAT, allocation or audit side effects may survive a
  rejected posting. Authorization remains mandatory at database boundaries.

An implementation could use a shared period lock held by posting transactions
and an incompatible close lock held through closure COMMIT, with final status
validation after lock acquisition. This is a design constraint, not an approved
replacement SQL definition. Lock order across periods, invoices, payments and
journals must be reviewed against every current function and direct-write path.

Phase 2R cannot verify current production definitions with available access.
It therefore adds no financial function, trigger, policy or migration correction.
The historical model is diagnostic evidence only. A current-schema clone must
pass both commit-order schedules and all financial/authorization regressions
before a correction can be accepted.

If current approved semantics permit pre-close transactions to commit after
closure, that behavior conflicts with this contract. Stop that correction and
obtain an engineering decision on draining versus cancellation/retry, lock wait
and timeout behavior, and any reconciliation required for existing workflows.
Do not silently weaken this contract or retrofit unknown financial definitions.

Reopening, backdated postings, adjustments, and service-role exceptions require
their existing approved definitions to be inspected; no new exception is implied.

## Phase 2R evidence

Current implementation verification is BLOCKED. The historical posting-before-close test demonstrates a violation: closure commits while posting is held, then posting commits. The close-before-post test permits an overlapping posting only because it demonstrably commits while closure is still uncommitted; a later posting after closure rejects. This second observation satisfies the contract for that schedule and does not repair the first.

No implementation was attempted. The contract itself is explicitly authorized by the Phase 2R mission. The compatibility decision is conditional on discovering current approved semantics that grandfather transactions started before closure: approve draining versus cancellation/retry and associated timeout behavior before changing that approved behavior. No further approval to merely document the requested contract is inferred.
