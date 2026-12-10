# ADR-0004: Keep repository metadata as source of truth

- Status: accepted
- Date: 2026-07-31
- Owners: engineering

## Decision

Store ecosystem metadata in reviewable YAML and Markdown. Dashboards render these records but do not become the only place data exists.

## Consequences

History, review, and automation remain portable. Validation is required to prevent schema drift.
