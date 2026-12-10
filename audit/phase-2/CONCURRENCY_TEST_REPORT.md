# Concurrency tests

Status: PARTIAL. Isolated local source execution only. The PostgreSQL financial model uses the exact historical 2026-08-24 metadata capture, its captured routine ACLs, 12 subsequent canonical migrations and two P2 authorization guards. It is not an attestation of current production definitions, data or permissions.

Each schedule uses independent PostgreSQL sessions at default READ COMMITTED. The first financial operation is held before commit; PgSleep is observed as a barrier and competing Lock waits are inspected through pg_stat_activity. This is a deterministic schedule test, not a load/stress proof.

| Schedule | Observed lock wait | First/second exits | Result |
| --- | --- | --- | --- |
| double-payment | true | 0/3 | PASS_HISTORICAL_MODEL |
| double-reversal | true | 0/3 | PASS_HISTORICAL_MODEL |
| payment-before-reversal | true | 0/3 | PASS_HISTORICAL_MODEL |
| reversal-before-payment | true | 0/3 | PASS_HISTORICAL_MODEL |
| double-purchase-post | true | 0/3 | PASS_HISTORICAL_MODEL |
| reversal-before-direct-allocation | true | 0/0 | FAIL_HISTORICAL_MODEL |

Five schedules pass: double payment, double reversal, payment before reversal, reversal before helper payment, and double purchase posting. The direct-allocation schedule waits for the invoice lock but continues after reversal commits: both transactions succeed. The committed balance is 115 paid + 115 credited against 115 grand total, producing -115 outstanding. Serial post-reversal direct allocation rejects; the failure requires the interleaving. Narrowing organization checks does not claim to fix this same-tenant concurrency defect.

Period-close observation: a posting validates while open and is held before commit; period closure commits while the posting is held, then posting commits. No common serialization was observed. The test asserts a strict close barrier; the approved commit-order/close contract and current implementation are unavailable, so business-defect interpretation remains POTENTIAL and remediation BLOCKED. Already-closed-period rejection passes.

Missing current post_payment, allocation validator and assert_open_period authority prevents a safe complete core repair. Source financial bodies are unchanged. Exact SQL, errors and interleavings are in db-authoritative-acl-rehearsal/transcripts.json and observations.
