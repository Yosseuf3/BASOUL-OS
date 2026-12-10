# Single master remediation sequence

Planning only; Phase 0 stops after delivery. Engineering approval is required before any Phase 1 source implementation. Production changes retain separate approval and must not be inferred from this document.

| Order | Primary phase | Canonical records | Exit gate |
| --- | --- | --- | --- |
| P1 | Production Security and Dependency Hardening | 60 | Runtime/tool dependency decisions, upload/service hardening and production SQL verification or explicit blocked release gate |
| P2 | Accounting Integrity and Reproducibility | 4 | Reviewed executable schema/lock and real financial invariant/concurrency evidence |
| P3 | Canonical Identity and Tenant Integration | 2 | One canonical config/header contract, negative tenant/role tests |
| P4 | CAD and Architectural Engine Reliability | 5 | Nested schemas, graph/revision and converter resource acceptance |
| P5 | Governance and Commercial Release Readiness | 3 | Governance, token parity, signed artifact/console lineage and commercial readiness evidence |

## P1 — Production Security and Dependency Hardening

First review deployed runtime/framework chains in AI/HQ/OS; a MEDIUM deployed framework issue can outrank a HIGH eslint/Expo build-only issue. Treat release tooling that handles signing/service credentials separately from app bundles. Then establish gateway ingress authentication and upload intake limits/error disclosure, reconcile Python package preconditions and compatible framework fixes, and retain both RLS source fixes without reapplying them. Database metadata verification stays blocked until naturally available authorized access. Isolated research/tooling items remain in P1 ownership but may need explicit owner-approved, expiring deferral before a gate is closed; no exception is pre-approved by this plan.

## P2 — Accounting Integrity and Reproducibility

Pin compatible web dependencies and Node 22 support, commit a reviewed lock in later authorized work, authenticate the recovered historical schema, restore a complete executable baseline without inventing live SQL, and run real financial races/invariants. Source reconstruction and test foundations precede a concurrency fix claim. Missing save_purchase_invoice_draft and public/private wrapper differences need explicit reconciliation.

## P3 — Canonical Identity and Tenant Integration

Align canonical URL/key resolution for tenant authority, storage and memory; fail closed on incomplete/mixed pairs. Coordinate OS→AI header forwarding and active tenant validation. Keep Accounting role-shadow mappings subordinate to OS identity, and test wrong-tenant/inactive/forged-user/owner invitation boundaries.

## P4 — CAD and Architectural Engine Reliability

Nested CAD and scene graph schemas must validate structure, finite geometry, bounded counts and referential integrity. Add revision/ETag compare-and-swap and recoverable conflict handling; validate malformed bodies. Add converter timeout/output/process budgets with child cleanup. P1 gateway boundary is an end-to-end acceptance dependency, not permission to change production ingress.

## P5 — Governance and Commercial Release Readiness

Update lifecycle/evidence authority, preserve immutable BASOUL assets, document mechanics/brand token ownership and parity, and correlate current binaries/signatures/store tracks to source/EAS IDs. Historical local binaries and simulator builds cannot satisfy current release gates.

## Cross-phase dependency map

| Canonical finding | Dependency | Kind |
| --- | --- | --- |
| BAS-QUALITY-COVERAGE-001 | BAS-ACC-SCHEMA-001 | Complete local schema prerequisite for meaningful financial runtime tests |
| BAS-ACC-CONCURRENCY-001 | BAS-ACC-SCHEMA-001 | Complete local schema prerequisite for meaningful financial runtime tests |
| BAS-CONTRACT-AI-001 | BAS-AI-CANONICAL-CONFIG-RESOLVER | Coordinate shared canonical configuration and tenant integration acceptance |
| BAS-OS-CAD-003 | BAS-OS-GATEWAY-001 | Gateway authentication/ingress must be established before declaring safe end-to-end ingestion |
| BAS-OS-CAD-CONVERTER-BUDGET | BAS-OS-GATEWAY-001 | Gateway authentication/ingress must be established before declaring safe end-to-end ingestion |

Production-release gates are kept in a separate register column. They do not falsely block independent local schema/config/geometry work, and OS migration verification is not assumed to be the Accounting database's schema authority. The coarse execution order remains P1 → P2 → P3 → P4 → P5.

## Definition of done

Each canonical ID needs its listed acceptance test, exact changed commit/lock, independent evidence, owner review, and rollback plan. A source fix must be distinguishable from deployed evidence. No release PASS until relevant blocked gates are resolved or explicitly accepted by engineering with bounded scope, owner and expiry. Every original ID remains traceable when its parent/effect duplicate is closed by a root-chain fix.

