# ADR-P20-002: Repository strategy

- Status: proposed
- Owner: Engineering Council
- Review date: 2026-08-16
- Approval record: pending

## Context
Eight repositories exist; three named records have no verified repository and OS has two lines.
## Decision
Keep current repositories intact. Create a repository only for an independently owned, released, and operated boundary.
## Alternatives
Immediate monorepo; repository per package; retain ambiguity.
## Consequences
HQ registry is authoritative; cross-repository automation needs explicit contracts.
## Security impact
No permission consolidation; least privilege remains per repository.
## Privacy impact
No data movement.
## Migration impact
No repository move in Phase 0.
## Rollback
Revert registry proposal without moving source history.
