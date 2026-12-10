# Embodied Interaction Foundation

YOSSEUF R1 v0.3.0 Alpha adds a provider-neutral, explicitly user-controlled embodied interaction boundary. The web experience coordinates voice capture, transcription, retrieval, generation, speech output, face state, lip sync, and bounded expression through one observable interaction lifecycle.

The canonical path is `idle → listening → transcribing → retrieving → thinking → speaking → idle`. `cancelled`, `interrupted`, `offline`, and `failed` provide recoverable terminal states. Invalid transitions are rejected by `InteractionStateMachine`.

This milestone deliberately excludes full 3D rendering, voice cloning, biometrics, autonomous recording, autonomous camera access, sensitive emotion inference, and autonomous external writes.
