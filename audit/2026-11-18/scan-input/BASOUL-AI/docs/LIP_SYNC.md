# Lip Sync

`@r1/animation` exposes provider-neutral lip-sync frames, timelines, controllers, and renderers. `MockLipSyncProvider` produces deterministic viseme timing for tests and demos; `TimelineController` provides play, pause, resume, stop, seek, and rate controls.

The browser Alpha uses a lightweight speaking animation. Real phoneme or audio-amplitude providers may be added later behind the same interface without changing the conversation engine.
