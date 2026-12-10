# Architecture

The lab has four boundaries:

1. **Research definition** — track charters, hypotheses, manifests, and fixtures.
2. **Execution** — a deliberately small SDK and dry-run-first runner.
3. **Evidence** — typed metrics, immutable result artifacts, findings, and comparison reports.
4. **Governance** — validation, safety policy, cost caps, promotion records, and read-only dashboard.

R2 contains no R1 dependency, credential, deployment target, or write integration. Provider adapters must implement a future neutral contract and remain disabled unless explicitly configured. Registry JSON is the authoritative index; the dashboard reads it at build time and has no mutation path.
