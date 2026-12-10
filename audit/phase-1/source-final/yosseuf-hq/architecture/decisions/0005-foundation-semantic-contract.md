# ADR-0005: Foundation semantic tokens are mandatory

- Status: accepted
- Date: 2026-07-31
- Owners: engineering
- Supersedes: none

## Context

HQ must communicate status consistently across light, dark, responsive, and RTL contexts without creating a parallel design language.

## Decision

YOSSEUF Design System Foundation v1.0.0 is the only supported visual contract. Product rules consume `--ys-*` semantic roles. Raw visual values remain isolated inside the signed Foundation adapter in `app/foundation.css`. Automated validation rejects raw product styling and non-Foundation custom properties.

## Consequences

Visual changes are centralized and reviewable. Components can change theme or direction without redefining their presentation contract.
