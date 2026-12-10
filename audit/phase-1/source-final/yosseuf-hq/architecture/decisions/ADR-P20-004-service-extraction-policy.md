# ADR-P20-004: Service extraction policy

- Status: proposed
- Owner: Architecture Council
- Review date: 2026-08-16
- Approval record: pending

## Context
Premature services add operational and security cost.
## Decision
Extract only after measurable scaling, ownership, isolation, release, or security need; require API, SLO, runbook, data owner and rollback plan.
## Alternatives
Microservices by default; permanent monolith.
## Consequences
Default remains in-process modules.
## Security impact
Every network boundary requires authentication and threat modelling.
## Privacy impact
No cross-service data transfer without purpose and retention definition.
## Migration impact
Use strangler adapters after approval.
## Rollback
Route traffic back to the in-process implementation.
