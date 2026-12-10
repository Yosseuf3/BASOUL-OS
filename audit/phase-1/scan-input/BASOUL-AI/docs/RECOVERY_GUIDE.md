# Recovery guide

Applies to YOSSEUF R1 v1.0.0 Production. The verified rollback target at launch is the immutable v0.9.0-rc.1 artifact.

Classify incidents as provider, database, network, deployment, connector, or privacy boundary failures. Stabilize first: disable the affected connector or fall back to a known-safe provider, preserve read-only behavior, and stop external writes. Never bypass approvals to accelerate recovery.

For deployments, identify the last green commit and promote its verified artifact. For provider failures, use configured fallback order and confirm responses disclose degraded mode. For database failures, suspend persistence and validate ownership before resuming. For cache faults, invalidate only affected data. For suspected leakage, revoke credentials, contain access, preserve content-free evidence, and follow the security incident process.

Recovery is complete only after health, UI, fallback, data ownership, approval gates, and audit integrity are verified. Record the rollback identifier and corrective action. Reconciliation must be explicit; do not replay failed writes automatically.
