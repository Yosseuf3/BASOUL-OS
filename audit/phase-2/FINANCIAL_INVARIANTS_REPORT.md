# Financial invariants

Status: PARTIAL. Isolated local source execution only. The PostgreSQL financial model uses the exact historical 2026-08-24 metadata capture, its captured routine ACLs, 12 subsequent canonical migrations and two P2 authorization guards. It is not an attestation of current production definitions, data or permissions.

All results below concern synthetic data and the captured/historical model. Amounts are calculated by existing PostgreSQL numeric functions; no replacement accounting implementation is used.

| Invariant | Evidence/result |
| --- | --- |
| Balanced journals | Posting and aggregate base/transaction balance checks pass; unbalanced draft posting rejects atomically. |
| Sales and purchases | Authenticated sales and purchase posting pass with expected control accounts and balanced journals. |
| VAT | Synthetic 15% purchase VAT and fractional sales rounding pass; input/output VAT reversals pass. This is source-behavior testing, not tax compliance certification. |
| Receipts and supplier payments | Partial/full payments and sales receipt pass; excess payment rejects with no residual payment. |
| Credit notes/reversals | Sales credit note and unpaid purchase reversal pass; purchase received stock returns to zero; duplicate/paid invoice reversal rejects. |
| Duplicate posting | Sequential repeat rejects; competing purchase postings create exactly one journal. |
| Period lock | Already-closed period rejects posting without partial journal; overlapping close/post synchronization assertion fails. |
| Organization isolation | Foreign actor, viewer, anonymous and foreign account reject; guarded allocation insert/retarget reject cross-tenant target; same-tenant direct allocation passes. |
| Audit trail | Actor attribution present and authenticated audit modification cannot change rows; posted document/journal-line immutability holds. |
| Payment/reversal safety | Guarded helper schedules pass, but direct allocation/reversal interleaving leaves paid=115, credited=115, outstanding=-115. FAIL_HISTORICAL_MODEL. |

Final 37 passes / 2 failures across 39 checks. Evidence: db-authoritative-acl-rehearsal/results.json, transcripts.json and source-manifest.json. No live production invariants have been verified. Full current-core behavior, all possible financial workflows, FX, inventory stress and a production period-close contract are not established by this finite suite.
