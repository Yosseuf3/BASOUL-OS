# ADR-P20-008: HQ authority

- Status: proposed
- Owner: Engineering Council
- Review date: 2026-08-16
- Approval record: pending

## Context
HQ and Platform both present ecosystem information.
## Decision
HQ owns governance, registry, roadmap, risks, release index and cross-ecosystem ADRs. Platform is a read-only discovery replica; product repositories own product facts.
## Alternatives
Platform as authority; distributed unindexed documents.
## Consequences
Every replica exposes source and last verification date.
## Security impact
HQ integrations remain read-only in Phase 0.
## Privacy impact
HQ stores metadata, not product/user data.
## Migration impact
Platform consumption contract is deferred.
## Rollback
Consumers can read product evidence directly.
