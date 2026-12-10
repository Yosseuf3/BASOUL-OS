# YOSSEUF HQ

The engineering command center for the YOSSEUF ecosystem. HQ turns strategy, ownership, architecture, delivery, and operations into one version-controlled source of truth.

Current governance milestone: **YOSSEUF Platform 2.0 Phase 0 — No-Regret Cleanup & Registry Reconciliation**. HQ owns ecosystem governance metadata; product repositories remain authoritative for product behavior and operational data. See [the reconciliation summary](docs/reconciliation/EXECUTIVE_SUMMARY.md) and [data ownership](governance/DATA_OWNERSHIP.md).

Current Platform product release: **v2.0.0**, published 2026-08-02. Its authority is limited to read-only engineering intelligence and documentation discovery; HQ remains authoritative for governance, R1 remains production, and R2 remains isolated research. See [the verified release record](releases/PLATFORM_v2.0.0.md).

## Start here

| Need | Source of truth |
|---|---|
| What exists and who owns it? | [`manifest/ecosystem.json`](manifest/ecosystem.json) |
| What are we building next? | [`roadmap/ROADMAP.md`](roadmap/ROADMAP.md) |
| Why was an architecture choice made? | [`architecture/decisions/`](architecture/decisions/) |
| What has shipped? | [`releases/RELEASES.md`](releases/RELEASES.md) |
| How do we build? | [`standards/`](standards/) |
| How do we operate and respond? | [`operations/`](operations/) |
| How do I add a repository? | [`docs/ONBOARDING.md`](docs/ONBOARDING.md) |
| Where are the documentation centers? | [`docs/`](docs/) |

## Command center

```powershell
npm install
npm run dev
```

The dashboard is a presentation layer. Canonical engineering records remain in reviewable repository files.

## Operating rhythm

- Weekly: owners refresh project health, risks, dependencies, and roadmap confidence.
- Per decision: create an ADR before a choice becomes expensive to reverse.
- Per release: publish evidence, migration notes, rollback steps, and owner.
- Per incident: follow the incident runbook, then capture corrective actions.
- Quarterly: review standards, archive stale plans, and reconcile the registry.

## Repository contract

Every YOSSEUF repository must declare an owner, lifecycle, criticality, documentation entry point, release policy, security contact, and operational tier. New repositories are not production-ready until they appear in the registry and pass the onboarding checklist.

See [CONTRIBUTING.md](CONTRIBUTING.md), [GOVERNANCE.md](GOVERNANCE.md), and [SECURITY.md](SECURITY.md).
