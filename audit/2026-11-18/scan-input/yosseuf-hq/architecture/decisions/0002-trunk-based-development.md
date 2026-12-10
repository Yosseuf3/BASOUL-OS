# ADR-0002: Use trunk-based development

- Status: accepted
- Date: 2026-07-29
- Owners: engineering

## Decision

Use short-lived branches, required review, and an always-releasable `main`. Incomplete behavior is isolated behind flags, not long-running integration branches.

## Consequences

Integration risk falls and release frequency improves; automated validation and small changes become mandatory.
