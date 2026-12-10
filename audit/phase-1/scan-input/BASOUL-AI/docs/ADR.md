# Architecture decisions

## ADR-009 — Freeze contracts and certify production behavior

Status: accepted, 2026-08-02. R1 v0.9 introduces no product capability. The route and subsystem inventory is frozen, while production budgets and reliability/security gates become executable data. Accessible route-level and global recovery boundaries are required. This makes candidate readiness repeatable without coupling operational certification to a provider or connector.

## ADR-008: Read-only grounded engineering intelligence

**Accepted.** HQ remains authoritative. Repository and deployment evidence is normalized with source and freshness metadata. Partial failure is preserved, inference is never promoted to fact, and release execution remains preview-only.

## ADR-007: Unified provider-neutral multimodal session

**Accepted.** R1 composes existing capabilities through a session and realtime orchestration layer. Captured modalities carry consent and temporary lifecycle metadata; observations, inference, memory, retrieval, and tool evidence stay separate. STT, TTS, lip sync, and face rendering use contracts and deterministic mocks.

## ADR-001 — Modular capability boundaries

**Status:** Accepted. Each intelligence capability is represented by a package contract. This keeps infrastructure and model providers replaceable.

## ADR-002 — Memory is provider-based

**Status:** Accepted. Alpha ships an in-memory implementation behind `MemoryProvider`; durable storage is deferred until retention, consent, and deletion policy are approved.

## ADR-003 — Deterministic Alpha conversation

**Status:** Accepted. The web demonstration uses transparent deterministic responses. Model execution and autonomous tools are outside v0.1.0.

## ADR-004 — Corporate identity

**Status:** Accepted. The product uses Foundation v1.0.0 corporate tokens. Media identity is excluded because R1 is a product interface, not campaign artwork.

## ADR-005 — Provider-neutral model runtime

**Status:** Accepted. Conversation depends only on `LLMProvider`; vendor adapters are registered at composition time. Runtime selection and ordered fallback come from environment configuration. The mock provider remains the Alpha default, so no API credential or network access is required.

## ADR-006 — OpenAI is the first live provider

**Status:** Accepted. OpenAI Responses API lives entirely inside the OpenAI adapter. Conversation remains vendor-neutral and CI remains mock-only.

## ADR-007 — Supabase durable memory with RLS

**Status:** Accepted. Durable memory uses an injected provider and authenticated row ownership. Service-role access is not part of the product client.

## ADR-008 — External writes disabled

**Status:** Accepted. Alpha enables read and proposal previews. Confirmed and destructive execution are modeled but blocked, even after confirmation.
# ADR-006: Provider-neutral embodied boundaries

**Status:** Accepted for v0.3.0 Alpha.

Voice, face rendering, lip sync, expression, and interaction coordination are separate contracts with deterministic mocks. Browser APIs are adapters at the UI edge. This keeps conversation provider independence intact and prevents a 2D Alpha implementation from locking future renderers or speech providers.
# ADR-007: Transparent user-owned memory and invariant identity

**Status:** Accepted for v0.4.0 Alpha.

Supabase/PostgreSQL is the first durable memory adapter behind `MemoryProvider`; deterministic mocks remain mandatory. RLS is the ownership boundary, while application validation and explicit proposals are defense in depth. Personality modes may alter presentation but cannot modify the frozen identity, safety principles, memory honesty, or user autonomy rules.
# ADR-008: Preview-first operational agency

**Status:** Accepted for v0.5.0 Alpha.

Agency is modeled as a validated DAG with risk, permission, approval, reversible action, verification, audit, and reporting contracts. Vendor tools are plugins. The Alpha ships only a deterministic preview plugin so architecture can be proven without autonomous external writes. BLOCKED classification is absolute and cannot be overridden by approval.
# ADR-006: Visual context is explicit, temporary, and provider-neutral

Decision: core vision depends only on shared contracts; Alpha uses a deterministic mock; capture always starts from a user action; server persistence is disabled; findings distinguish observation from inference; Agency consumes evidence as untrusted and non-executable.

Consequences: CI needs no credentials, privacy behavior is auditable, and future provider/storage integrations require adapters and a separate security decision.
