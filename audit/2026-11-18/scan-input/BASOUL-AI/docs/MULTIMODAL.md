# Multimodal sessions

R1 v0.7 combines text, voice, image, document, selected-screen evidence, memory, personality, tools, citations, face, and voice state under one session and turn identity. Every captured modality carries consent, source, timestamp, confidence, and temporary-lifecycle metadata. Sessions can be interrupted, cancelled, resumed, exported, or deleted. No modality bypasses validation, approvals, or privacy controls.

Core code lives in `packages/multimodal`. Providers remain behind LLM, STT, TTS, vision, lip-sync, and renderer interfaces; deterministic mocks are the credential-free default.
