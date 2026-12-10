# Data ownership

Status: Phase 0 baseline

Authority: YOSSEUF HQ
Last reviewed: 2026-08-02

The machine-readable authority map is [`data-ownership.json`](data-ownership.json). Authority means the source allowed to resolve conflicts; it does not grant HQ write access to product data.

Rules:

- Product repositories own product behavior and operational data.
- HQ owns ecosystem governance, registry, roadmap, shared risks, and cross-repository ADR indexing.
- Platform may read and present HQ records but is not an authority replica.
- Deployment providers and runtime health endpoints remain authoritative for live state.
- Unknown ownership blocks promotion; it must never be replaced with an assumption.
- Phase 0 integrations are read-only. No permission or production write boundary changes are authorized.

Conflict resolution follows the per-domain rule in the JSON table. Security and operational owners are distinct where practical; approval remains governed by repository CODEOWNERS and governance policy.
