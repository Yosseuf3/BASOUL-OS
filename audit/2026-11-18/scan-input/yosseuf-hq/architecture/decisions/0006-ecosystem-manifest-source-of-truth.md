# ADR-0006: Ecosystem manifest is the platform source of truth

- Status: accepted
- Date: 2026-07-31
- Owners: Engineering Council
- Supersedes: ADR-0004 for ecosystem-level metadata

## Context

Product versions, deployments, platforms, dependencies, quality signals, and release state must remain coherent across HQ. Maintaining equivalent registry and release data in multiple files creates drift.

## Decision

`manifest/ecosystem.json` is the canonical machine-readable description of the YOSSEUF platform. The dashboard, registry validation, release matrix, and architecture atlas derive from or link to this manifest. Product repositories remain authoritative for their implementation details.

Ecosystem releases use the `ecosystem-vMAJOR.MINOR.PATCH` tag namespace so they cannot be confused with HQ product releases.

## Consequences

- A manifest change requires CI validation and Engineering Council review.
- Registry indexes and documentation may explain the data but must not copy it as another source.
- ADR-0004 remains historical and is superseded only for ecosystem-level metadata.
