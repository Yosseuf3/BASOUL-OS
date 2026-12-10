# BASOUL PMO — Current State

Verified: 2026-08-29
Authority: BASOUL HQ
Copyright: ELSHENAWY RADWAN

## Operating model

BASOUL HQ governs strategy, architecture authority, lifecycle decisions, risk acceptance and repository truth. The PMO is an internal HQ capability responsible for execution visibility, sequencing, dependencies, milestones, risks and evidence-based reporting.

The former `Yosseuf3/YOSSEUF-Program-Management` repository is no longer required as a separate source of truth. Its 2026-08-02 charter, portfolio strategy and project registry are preserved under `pmo/history/2026-08-02/` as historical evidence. The original repository should be retained read-only until explicit archive approval, then archived rather than used for new work.

## Canonical execution inputs

- Repository lifecycle and authority: `manifest/ecosystem.json`
- Governance decisions: `governance/`
- Architecture decisions: `architecture/decisions/`
- Operational records: `operations/`
- Releases: `releases/`
- Roadmap: `roadmap/`
- Historical PMO evidence: `pmo/history/`

## Rules

1. Do not duplicate repository status in a second registry.
2. Current-state PMO reporting must read from HQ canonical records.
3. Historical PMO documents are evidence, not current truth.
4. No PMO record may override product repository authority.
5. Repository archive/delete/rename decisions require the documented explicit approval gate.

## Consolidation status

PMO source-of-truth migration: COMPLETE.
Legacy PMO repository disposition: READY FOR ARCHIVE APPROVAL.
