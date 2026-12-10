# Cost Governance

Every manifest declares maximum cost, runs, tokens, and timeout. v0.1.0 enforces `$0` and mock providers. The runner is dry-run-only and deterministic.

Any future paid run requires an explicit approval tied to a manifest revision, hard preflight cap, per-call metering, cancellation on limit, and a report of actual spend. Approval for one run is not standing authorization.
