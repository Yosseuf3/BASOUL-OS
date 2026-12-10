# Phase 2 executive summary

Status: PARTIAL. Isolated local source execution only. The PostgreSQL financial model uses the exact historical 2026-08-24 metadata capture, its captured routine ACLs, 12 subsequent canonical migrations and two P2 authorization guards. It is not an attestation of current production definitions, data or permissions.

All 4 original P2 findings are accounted for. BAS-ACC-REPRO-001 is fixed locally; schema authority remains BLOCKED; coverage is PARTIAL; payment/reversal safety remains BLOCKED with a reproduced historical-model failure. Three supplementary findings are fully traced: inactive canonical membership and cross-tenant allocation are fixed locally; period-close serialization remains blocked pending authority and contract review.

Final financial database suite: 37/39 checks pass; two failures are deliberately retained and return nonzero. Existing 25 regressions, typecheck, two clean root installs, local production build and full/production root dependency audits pass. No root dependency advisories reported. No financial posting, VAT or payment core body was invented or rewritten. The 32 original migrations and 7 protected brand/identity files are byte-identical.

The schema capture replays locally after restoring 219 captured routine grants omitted by its original renderer. This repair improves historical test fidelity and does not establish current production authority. Twelve migration-tree routine gaps remain: eleven historical candidates, one wholly missing available definition.

Two guarded authorization migrations are source-only: supabase/migrations/20261122113227_require_active_canonical_accounting_membership.sql and supabase/migrations/20261122113623_enforce_allocation_invoice_organization.sql. Unexpected existing bodies/policies cause an exception before replacement. They have not been applied to production.

| Canonical main | Phase 2 parent | Final local result |
| --- | --- | --- |
| 28820e1703613783f918b64dc4ce9015637ab7e8 | a5cb200be93d791cbd3414802ede5f77d7998745 | e88a4e05f3137d6babdc8ea8998a8179b4bd8e48 |

No production mutation, paid build, push, merge or deployment. Phase 3 has not started; await engineering review.
