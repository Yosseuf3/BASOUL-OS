# YOSSEUF R1 v0.5.0 Alpha — Operational Agency

## Included

- Goal planner producing explicit execution plans and validated DAGs.
- Sequential, parallel, conditional, retry, and failure-branch contracts.
- Approval, rejection, modification, timeout, history, scoped permissions, and risk classification.
- Plugin-based orchestration for GitHub, Vercel, Supabase, and future tools.
- Reversible action contract with execute, undo, and verify.
- Immutable execution audit records and structured reports.
- Strict operational state machine and user-facing Agency Center.
- Tests, architecture, ADR, API, development, deployment, and verification documentation.

## Safety boundary

Production v0.5 is preview-only. BLOCKED operations cannot be approved, destructive actions never run without explicit scoped approval, and no autonomous external writes are enabled.
