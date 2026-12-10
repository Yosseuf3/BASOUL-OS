# Production certification

Release: `v1.0.0`. Freeze date: 2026-08-02. Scope: certification and launch only.

The certification gate requires lint, typecheck, all contract tests, production build, production dependency audit, secret scan, frozen API inventory, accessible loading and recovery paths, documented performance budgets, complete failure coverage, security controls, frozen documentation, green CI, successful production deployment, and zero unresolved release blockers.

Subsystem review covers Conversation, Memory, Personality, Vision, Agency, Companion, Dashboard, Operations, Daily Brief, Knowledge, Calendar, Tasks, Files, and Goals. No subsystem receives a redesign or expanded permission. Production evidence is recorded in `VERIFICATION_v1.0.0.md` and the signed scope is described in `PRODUCTION_CERTIFICATE_v1.0.0.md`.

Approval correctness, privacy, and evidence integrity override latency. A missing measurement fails its performance gate. A degraded dependency must be visible and must not claim persistence or action success. Certification is issued only after every gate is evidenced and the HQ registry records Production status.
