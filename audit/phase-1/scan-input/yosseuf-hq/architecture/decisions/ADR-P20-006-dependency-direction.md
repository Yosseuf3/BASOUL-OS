# ADR-P20-006: Dependency direction

- Status: proposed
- Owner: Architecture Council
- Review date: 2026-08-16
- Approval record: pending

## Context
Circular product dependencies make independent releases unsafe.
## Decision
Products may depend on released Foundation/contracts; governance and portals read product evidence. Product runtimes must not depend on HQ or Platform presentation code.
## Alternatives
Unrestricted imports; central runtime monolith.
## Consequences
Adapters are required at ownership boundaries.
## Security impact
Reduces transitive supply-chain and privilege paths.
## Privacy impact
Prevents accidental data access through presentation dependencies.
## Migration impact
Existing claimed edges require evidence before enforcement.
## Rollback
Temporarily approve a time-bound exception.
