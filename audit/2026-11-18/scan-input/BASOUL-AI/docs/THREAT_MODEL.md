# Threat Model

## Connected engineering data

Threats include stale status presented as current, forged repository evidence, prompt injection in documentation, connector privilege expansion, partial-failure masking, secret leakage, and unintended release actions. Source attribution, freshness warnings, fact/inference separation, read-only adapters, circuit breakers, safe errors, content-free audits, and preview-only release workflows mitigate them.

## Multimodal additions

Threats include concealed capture, lingering tracks, prompt injection, malicious uploads, transcript leakage, spoofed tool evidence, approval bypass, biometric inference, desynchronization, and interruption failure. Controls include consent and indicators, immediate reset, temporary lifecycle, validation, source separation, approval gates, content-free audits, latency tests, safe errors, and rate limiting.

## Protected assets

User images, documents, screens, source metadata, extracted text, visual findings, evidence, memory, credentials, and Agency permissions.

## Threats and controls

- Hidden or continuous capture: no automatic capture calls, no recorder, visible indicator, native user picker, immediate track stop.
- Malicious files: MIME and extension allowlist, 12 MB limit, bounded metadata body, no file execution, safe errors.
- Visual prompt injection: instruction patterns are isolated; document content is data and never changes system policy or permissions.
- Biometric misuse: face recognition, identity matching, sensitive-trait inference, and biometric profiling are prohibited and absent.
- Hallucinated text or geometry: observed/inferred separation, confidence, citations, unreadable-area warnings, no unsupported dimensions.
- Data retention: no server persistence in Alpha, no-store responses, client object URLs revoked on clear/unmount.
- Agency escalation: evidence is untrusted, preview-only, and cannot grant permissions or trigger external writes.
- Denial of service: strict schema, field limits, file limits, abort support, deterministic provider.

Residual risk: metadata can still contain sensitive filenames. Users should rename highly sensitive files before upload; a future encrypted temporary-byte pipeline requires a separate security review.
