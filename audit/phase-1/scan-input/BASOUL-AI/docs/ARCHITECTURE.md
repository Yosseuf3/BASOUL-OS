# Architecture

Version 1.0.0 is frozen and indexed by `ARCHITECTURE_BOOK.md`.

## v0.9 production freeze

The existing layered architecture is frozen. `packages/production` adds certification metadata only: budgets, failure coverage, security controls, frozen API inventory, and release gates. It does not enter conversation orchestration or grant new capabilities. App Router error/loading boundaries provide accessible recovery. All provider, connector, memory, vision, and agency isolation rules remain unchanged.

## v0.8 companion layer

`packages/companion` composes calendar, tasks, projects, knowledge, files, goals, reviews, focus, and automation previews above existing memory, operations, conversation, and approval boundaries. Its core is connector-neutral and deterministic in CI. No companion workflow receives external-write authority.

## v0.7.5 operations layer

`packages/operations` composes read-only registry data, grounded cross-repository intelligence, engineering decisions, release assessment, reliability, and observability. Facts, inferences, and recommendations remain distinct. Connector failures degrade independently; no operation acquires write authority.

## v0.7 multimodal layer

`packages/multimodal` owns session identity, realtime state, context fusion, bounded modes, and performance budgets. It composes existing provider, memory, personality, agency, vision, voice, animation, and emotion modules. Core code depends only on provider-neutral contracts. Capture requires a direct user action and tracks stop immediately.

YOSSEUF R1 v0.1.0 is a modular monorepo-shaped Alpha. `app/` is the deployable product surface; `packages/` contains capability contracts with no dependency on the web interface.

## Runtime flow

1. The conversation engine creates a structured context.
2. The memory provider retrieves relevant conversations, projects, decisions, and preferences.
3. The knowledge layer supplies versioned ecosystem context.
4. The personality engine applies identity, values, style, and response policies.
5. The conversation engine sends the normalized request through the provider-neutral `LLMProvider` interface. A registry selects the runtime provider and ordered fallbacks.
6. The orchestrator may dispatch a typed tool adapter.
7. The response returns to the UI; voice, vision, and animation remain optional ports.

## Dependency rule

UI depends on SDK contracts. Capability packages must not import UI or deployment code. Integrations implement orchestrator contracts. Providers are replaceable at module boundaries.

The conversation engine imports only the shared provider contract. Vendor adapters normalize OpenAI, Anthropic, Google, Ollama, and future provider behavior behind chat, streaming, tool-call, structured-output, embedding, usage, retry, error, and health-check types. v0.2 production selects OpenAI; CI selects mock. Durable memory and retrieval remain provider abstractions. Tool policy and auditing sit between model proposals and every integration.

## Alpha validation

The running experience exercises a deterministic conversation path, local UI memory, ecosystem knowledge, a 2D idle face, and interface state. This proves composition without claiming production AI, durable memory, biometric vision, or real external actions.
# v0.3 embodied interaction boundary

`@r1/voice`, `@r1/animation`, `@r1/emotion`, and `@r1/interaction-state` form a provider- and renderer-neutral embodied layer. The conversation engine remains independent of STT, TTS, lip-sync, face, and expression vendors. The interaction machine coordinates observable state while deterministic mocks keep CI credential- and device-free.
# v0.4 memory and personality pipeline

Input flows through intent and sensitivity classification, user-scoped memory retrieval, approved knowledge retrieval, personality-mode selection, the provider-neutral conversation runtime, transparent memory proposal, and content-free audit recording. Conversation depends only on `MemoryProvider` and the personality profile contract; Supabase and model vendors remain adapters at the edge.
# v0.5 operational agency

The agency layer is isolated under `apps/r1/src/agency` and depends on contracts rather than vendor clients. Goals flow through understanding, planning, DAG validation, risk classification, scoped approval, plugin resolution, execution, verification, immutable audit, and reporting. The preview-only production plugin proves orchestration without enabling autonomous external writes.
# v0.6 Vision & Workspace Awareness

`VisionCenter → /api/vision → VisionEngine → VisionProviderRegistry → provider adapter` is the visual analysis path. Findings reference `VisualEvidence`; the Agency bridge emits an untrusted, non-executable evidence envelope. Capture and preview state stay client-side and temporary.
