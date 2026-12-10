# ADR-P20-003: Shared package strategy

- Status: proposed
- Owner: Package Council
- Review date: 2026-08-16
- Approval record: pending

## Context
Similar contracts exist in R1, OS, Platform, and AI Core, but usage evidence is incomplete.
## Decision
Share only stable, consumer-proven contracts. Packages require owner, versioning, compatibility, security review, and at least two confirmed consumers.
## Alternatives
Extract everything; copy everything; make AI Core the automatic owner.
## Consequences
Some duplication remains until evidence justifies extraction.
## Security impact
Published packages require provenance and dependency auditing.
## Privacy impact
Data-bearing models need privacy review.
## Migration impact
Consumers adopt versioned packages incrementally.
## Rollback
Pin previous package or restore local implementation.
