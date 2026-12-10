# ADR-P20-005: Data ownership

- Status: proposed
- Owner: Data Governance
- Review date: 2026-08-16
- Approval record: pending

## Context
Registry, product, runtime and operational facts currently have different sources.
## Decision
Adopt `governance/data-ownership.json`; HQ governs shared metadata but never becomes the product-data writer.
## Alternatives
HQ owns all data; each dashboard invents its own truth.
## Consequences
Replicas must cite authority and freshness.
## Security impact
Write boundaries stay least-privilege.
## Privacy impact
R1, OS and R2 retain their own privacy boundaries.
## Migration impact
Readers label replicas and conflicts.
## Rollback
Revert consumers to direct authoritative sources.
