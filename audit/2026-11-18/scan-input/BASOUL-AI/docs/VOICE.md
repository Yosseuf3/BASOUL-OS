# Voice Layer

`@r1/voice` defines neutral contracts for microphone capture, voice activity detection, speech-to-text, text-to-speech, audio validation, voices, locales, and deterministic mocks. A core consumer never imports a vendor SDK.

The browser Alpha uses hold-to-talk capture with an explicit permission prompt, visible recording status, cancel control, 20-second limit, English and Arabic locale selection, and text fallback. Temporary capture buffers are discarded after transcription handoff or cancellation.

Speech output is opt-in and supports play/replay, pause, resume, stop, language, rate, and text equivalence. Auto-play defaults off. CI uses mocks and needs no microphone or provider credential.
