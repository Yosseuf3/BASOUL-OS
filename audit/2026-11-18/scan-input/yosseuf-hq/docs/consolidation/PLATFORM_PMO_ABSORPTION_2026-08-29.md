# BASOUL Platform + PMO Absorption Record

Date: 2026-08-29
Status: Migration implementation
Copyright: ELSHENAWY RADWAN

## Objective

Reduce ecosystem source-of-truth fragmentation without merging independent product bounded contexts.

## Platform absorption

The unique value of `Yosseuf3/YOSSEUF-Platform` was its read-only engineering portal: repository visibility, architecture, SDK/package/API/integration surfaces, standards and evidence-oriented engineering intelligence.

HQ now owns the canonical registry and governance. A new `/portal` route in HQ exposes the useful engineering-portal function directly from `manifest/ecosystem.json`, eliminating the old HQ → Platform duplicated snapshot pattern.

The old Platform repository remains historical evidence until explicit archive approval. It must not receive new authoritative ecosystem state after this migration.

## PMO absorption

PMO is now an internal HQ operating capability. Current PMO truth is defined in `pmo/CURRENT_STATE.md`; historical 2026-08-02 PMO evidence remains under `pmo/history/2026-08-02/`.

The former Program Management repository is therefore no longer needed as an independent current-state authority and is ready for archive approval after this branch passes deployment/quality gates.

## Repositories intentionally kept separate

- BASOUL-OS — product/integration surface
- BASOUL-AI — governed AI product and AI-domain records
- BASOUL-Accounting — ledger-grade accounting system of record
- BASOUL-Design-System — shared YVL mechanics foundation
- BASOUL HQ — governance, PMO and engineering portal
- BASOUL LABS / R2 — isolated research

## Historical repositories

- `YOSSEUF-OS-V1`: keep archived as lineage evidence.
- `yosseuf-ai-core`: archived retirement candidate; deletion remains separately gated because repository deletion destroys GitHub history.

## Completion gates

- HQ `/portal` builds and deploys successfully.
- HQ manifest remains canonical.
- No product authority moves into HQ.
- PMO current state is HQ-owned.
- Legacy Platform/PMO repositories receive no new authoritative work.

Archive, rename or delete actions are not authorized by this record; those require explicit user approval.
