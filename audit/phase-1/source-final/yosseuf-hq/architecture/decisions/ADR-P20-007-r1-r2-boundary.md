# ADR-P20-007: R1/R2 boundary

- Status: proposed
- Owner: AI Experiences and Research
- Review date: 2026-08-16
- Approval record: pending

## Context
R1 is production; R2 explicitly declares experimental isolation.
## Decision
R2 cannot write to or deploy R1. Promotion requires reproducible evidence, safety/privacy review, product owner approval and a normal R1 implementation PR.
## Alternatives
Shared runtime branch; direct experiment promotion.
## Consequences
Research velocity is separated from production risk.
## Security impact
R2 defaults offline with no production credentials.
## Privacy impact
Synthetic data is default; real data requires explicit approval.
## Migration impact
Only contracts and evidence cross the gate.
## Rollback
Revert the R1 implementation; research evidence remains isolated.
