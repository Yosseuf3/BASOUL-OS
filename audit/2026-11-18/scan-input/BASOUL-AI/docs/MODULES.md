# Modules

| Package | Alpha state | Responsibility |
|---|---|---|
| personality | Implemented | Identity, values, behavior, style, policies |
| memory | Implemented | Long-term memory contract and local provider |
| knowledge | Implemented | Ecosystem source catalog and search |
| conversation | Implemented | Structured context and engine port |
| providers | Implemented | Provider-neutral LLM contracts, registry, selection, fallback, mocks |
| orchestration | Implemented | Adapter discovery and dispatch |
| integrations | Mocked | GitHub, Vercel, Gmail, Calendar, Supabase |
| voice | Interface | STT, TTS, VAD |
| vision | Interface | Camera, image, screen understanding |
| animation | Interface + UI proof | Idle, emotion, lip-sync |
| ui | Implemented | Corporate theme contract |
| sdk | Implemented | Stable package exports |
# Embodied modules (v0.3)

- `@r1/voice`: microphone, VAD, STT, TTS, audio validation, and mock contracts.
- `@r1/animation`: 2D face renderer, viseme timeline, lip-sync controller, and deterministic mocks.
- `@r1/emotion`: closed expression vocabulary and non-diagnostic policy.
- `@r1/interaction-state`: validated lifecycle and synchronized face/voice/tool state.
