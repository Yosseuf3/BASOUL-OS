# API

## Frozen contract

The v0.9.0-rc.1 route inventory and compatibility policy are frozen in `API_FREEZE.md`. The health response adds `apiVersion`, `featureFreeze`, and `subsystems`; existing fields and status semantics are preserved. Private routes continue returning `cache-control: no-store` and safe error bodies.

Version 1.0.0 preserves that contract. `GET /api/health` additively reports `components` for application, provider, memory, knowledge, agency, vision, dashboard, operations, and companion. Component values are `healthy`, `degraded`, or `unhealthy`; degraded optional persistence does not make provider-backed conversation unavailable.

## `POST /api/companion`

Validated actions are `dashboard`, `brief`, `calendar`, `tasks`, `review`, and `automation-preview`. Responses state source and write boundaries, use private freshness caching, and require approval for automation previews. No endpoint executes external actions.

## `POST /api/operations`

Read-only actions are `registry`, `brief`, `release`, `health`, and `workflow`. Inputs are validated and rate limited; request cancellation propagates to connectors. Successful responses use private freshness caching with stale-while-revalidate. Failures return an explicit degraded state without sensitive details.

## `POST /api/multimodal`

Accepts bounded `create`, `turn`, `interrupt`, `export`, or `delete` operations. Captured modalities require consent. Responses are no-store and rate limited; source data, raw audio, and external writes are not retained or enabled. `DELETE` clears temporary context.

The Alpha SDK is exported from `packages/sdk`.

- `identity` and `personality`: immutable R1 identity and response policy.
- `MemoryProvider`: `remember`, `recall`, and `forget` records across four domains.
- `ConversationEngine`: accepts input plus `ConversationContext` and returns a structured turn.
- `LLMProvider`: normalized chat, streaming, tools, structured output, embeddings, usage, errors, retries, and health checks.
- `ProviderRegistry` and `ProviderRouter`: runtime registration, selection, and ordered fallback.
- `createProviderRuntime`: environment-driven composition with mock-first defaults.
- `searchKnowledge`: searches versioned native sources.
- `ToolOrchestrator`: lists and executes typed adapters.
- `SpeechToText`, `TextToSpeech`, `VoiceActivityDetector`: voice ports only.
- `CameraSource`, `ImageUnderstanding`, `ScreenUnderstanding`: vision ports only.
- `DigitalFace`: idle, emotion, and lip-sync control surface.

No public network API is claimed in v0.1.0.

## v0.2 application routes

- `POST /api/conversation` validates normalized messages and emits newline-delimited streaming provider events.
- `GET /api/health` reports safe provider and memory diagnostic state without secrets.
# Embodied interfaces (v0.3)

The public SDK exports `SpeechToTextProvider`, `TextToSpeechProvider`, `VoiceActivityDetector`, `MicrophoneCapture`, `LipSyncProvider`, `LipSyncController`, `FaceRenderer`, `EmotionPolicy`, and `InteractionStateMachine`. Implementations must preserve cancellation, text fallback, explicit errors, health-independent mocks, and the privacy constraints documented in `PRIVACY.md`.
# v0.4 APIs

`GET/POST/PATCH/DELETE /api/memory` exposes authenticated, user-scoped search/export, proposal/remember, update, soft deletion, category clearing, and confirmed hard deletion. `GET/PUT /api/personality` returns or normalizes a versioned profile. Conversation streams `memory_context` before provider events and `memory_proposal` after the response. Neither event persists data silently.
# v0.5 agency API

`POST /api/agency` supports `plan`, `validate`, `approve-preview`, and `reject`. Plan responses include goal, DAG steps, dependencies, required permissions, estimated risk and duration, and success criteria. Approved previews use time-limited scoped grants and return a verification report with `externalWriteExecuted: false`.
# Vision API

`POST /api/vision` accepts bounded source metadata, mode (`image`, `document`, `screen`, or `architecture`), optional question, constraints, and extracted text. It returns analysis, Agency evidence, `stored: false`, and `externalActionAllowed: false`. `DELETE /api/vision` clears temporary server context; Alpha retains none.
