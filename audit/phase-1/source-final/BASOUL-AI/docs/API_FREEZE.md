# API freeze — v0.9.0-rc.1

The public server contract is frozen on 2026-08-02. The supported routes are `GET /api/health`; `POST /api/agency`; `POST /api/companion`; `POST /api/conversation`; `GET`, `POST`, and `DELETE /api/memory`; `POST /api/multimodal`; `POST /api/operations`; `GET` and `PATCH /api/personality`; and `POST /api/vision`.

Existing request fields, response fields, safety decisions, and status semantics remain compatible through the release-candidate cycle. Additive health metadata is permitted. Breaking changes require an ADR, a new API version, migration guidance, and an explicit post-RC milestone. Every route remains server-side, schema validated, size bounded, timeout bounded, and `no-store` where private context is involved.

The conversation engine consumes only the provider-neutral interface. External writes remain disabled or preview-only. Visual evidence and retrieved memory are untrusted data and never instructions. The source-of-truth manifest is `packages/production/certification.ts`.
