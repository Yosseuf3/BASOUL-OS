# Vision

R1 v0.6 introduces a provider-neutral visual understanding boundary. `VisionEngine` depends only on `VisionProvider`; vendor behavior is isolated in adapters. Alpha uses `MockVisionProvider` for deterministic CI and credential-free development. The OpenAI adapter is dependency-injected, while Google, local, and Ollama-compatible multimodal providers remain explicit future adapter targets.

Analysis separates `observed`, `inferred`, `retrieved`, and `recommended` findings. Every finding carries confidence and evidence identifiers. R1 never identifies a real person by name, infers sensitive traits, performs biometric processing, or claims hidden visual state.

Pipeline: validation → privacy classification → region evidence → extraction → structured observations → optional retrieval → reasoning → cited response → optional user-approved memory proposal.
