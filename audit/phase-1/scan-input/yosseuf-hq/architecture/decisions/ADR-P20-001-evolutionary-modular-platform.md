# ADR-P20-001: Evolutionary Modular Platform 2.0

- Status: proposed
- Owner: Architecture Council
- Review date: 2026-08-16
- Approval record: pending

## Context
The ecosystem has working products and overlapping platform concepts. A rewrite would discard evidence and increase irreversible risk.
## Decision
Evolve through measured modular boundaries while preserving deployable products. Require evidence before extraction.
## Alternatives
Big-bang rewrite; leave all boundaries implicit.
## Consequences
Change is slower but reversible; temporary duplication is tracked explicitly.
## Security impact
Existing controls remain; new boundaries require threat review.
## Privacy impact
No data movement is authorized by this proposal.
## Migration impact
Phase 1 may add adapters and contracts before moving code.
## Rollback
Remove unused adapters and retain the original product boundary.
