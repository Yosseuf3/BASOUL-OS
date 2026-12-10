# Operational Agency

R1 v0.5 introduces a bounded operational agency layer under `apps/r1/src/agency`. Natural-language goals become explicit execution plans with steps, dependencies, permissions, risk, duration, and success criteria. Plans are validated as directed acyclic graphs before approval or execution.

The Alpha production plugin is deliberately preview-only. It can demonstrate orchestration for GitHub, Vercel, Supabase, and future adapters without changing external state. A future write-capable plugin must implement execute, undo, and verify, pass the same permission and risk gates, and remain subject to explicit time-limited approval.

Lifecycle: `Idle → Understand → Plan → Validate → Approval → Execute → Verify → Report → Idle`. Validation may bypass approval only when every action is SAFE. Blocked operations cannot be approved.
