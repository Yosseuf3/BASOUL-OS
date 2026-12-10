# ADR-P20-009: Local/offline strategy

- Status: proposed
- Owner: Platform Architecture
- Review date: 2026-08-16
- Approval record: pending

## Context
R2 needs isolation; products may need resilient local behavior.
## Decision
Offline capability is explicit per product. Local data stores declare authority, sync, encryption, retention and conflict policy; offline mocks never imply production support.
## Alternatives
Cloud-only mandate; offline-first mandate.
## Consequences
Products may choose different modes under a common evidence standard.
## Security impact
Secrets and sensitive caches require encryption and expiry.
## Privacy impact
Local retention and deletion must be documented.
## Migration impact
No runtime change in Phase 0.
## Rollback
Disable optional offline paths without changing canonical data.
