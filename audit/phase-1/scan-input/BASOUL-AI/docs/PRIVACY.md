# Privacy

Privacy review status for v1.0.0: approved. The final operational guide is `PRIVACY_GUIDE.md`.

Personal companion data is accessed only through explicit UI actions or approved read-only connectors. R1 does not infer energy from biometrics, monitor activity, delete files automatically, or send notifications and communications autonomously.

Engineering diagnostics record health metadata, latency, fallback use, timestamps, and source identifiers only. Repository content, prompts, transcripts, credentials, and sensitive user data are excluded from operational logs and exported diagnostics.

## Multimodal sessions

Microphone and selected-screen capture require direct user action and a visible indicator. Stop ends tracks, playback, and lip-sync; delete clears temporary context. Hands-free never starts automatically. Raw audio is not retained by default. Hidden capture, biometrics, and autonomous control are prohibited.

Memory is transparent, optional, inspectable, editable, exportable, categorizable, and softly deletable. R1 does not silently store sensitive information, secrets, or raw credentials. Memory proposals must identify the domain and source before persistence. Users can disable memory, delete individual records, clear categories, or export all records.

Supabase transport must use HTTPS and an authenticated user session. Service-role keys are forbidden in browser code. Soft-deleted records remain available only for configured retention and operational recovery, after which expiry may mark or remove them according to approved policy.
# Embodied privacy additions (v0.3.0)

Microphone access is initiated only by an explicit hold-to-talk action and never runs in the background. The interface shows recording state, enforces a 20-second maximum, supports cancellation, and deletes temporary browser capture buffers after handoff. Voice output and auto-play are independently controlled; auto-play defaults off.

R1 performs no voice cloning, biometric identification, autonomous camera access, raw-audio retention, or sensitive emotion inference. Text remains available for every voice interaction.
# Memory privacy (v0.4)

Durable memory is opt-in, user-scoped, visible, attributable, and reversible. Sensitive candidates are rejected before persistence. Private sessions perform no durable retrieval or proposal. Users can exclude a memory without deletion, soft-delete individual or category records, export all records, or invoke a separately confirmed hard-delete workflow. Logs and analytics contain action metadata, never memory content, credentials, or raw tokens.
# Visual privacy in v0.6

Visual context is user-triggered, temporary, and deleted by default. Alpha does not persist uploaded bytes. Screen capture uses the browser's explicit picker, shows a capture indicator, and stops tracks immediately. Camera access, face recognition, biometric identity, sensitive-trait inference, background capture, and continuous recording are prohibited.
