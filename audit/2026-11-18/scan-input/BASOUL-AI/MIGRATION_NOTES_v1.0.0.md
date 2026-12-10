# Migration notes — v1.0.0

No data, API, architecture, connector permission, or user-workflow migration is required from v0.9.0-rc.1. Version 1.0.0 is a certification promotion of the frozen release candidate.

Operators should deploy the exact tagged commit, retain existing server-side environment configuration, and confirm `/api/health` reports `v1.0.0`. The health payload adds component-level status for application, provider, memory, knowledge, agency, vision, dashboard, operations, and companion. This is additive and does not remove or reinterpret existing fields.

Rollback is artifact based: promote the previously verified v0.9.0-rc.1 deployment. No database downgrade or memory transformation is needed. Do not rotate, copy, or re-enter credentials solely for this upgrade.
