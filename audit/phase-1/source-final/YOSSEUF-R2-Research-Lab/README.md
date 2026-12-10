# YOSSEUF R2 Research Lab

> **EXPERIMENTAL · NOT FOR PRODUCTION**

YOSSEUF R2 is the isolated research line for future intelligence capabilities. It is not a fork or replacement for YOSSEUF R1. The stable R1 product line is outside this repository and must never be modified by R2 automation.

## Safety posture

- Offline mocks and small synthetic fixtures are the default.
- Network access, live providers, model downloads, and external writes are disabled.
- Every manifest has a zero-dollar default budget and a deterministic dry-run command.
- No result is a product claim. Promotion requires the formal R2-to-R1 gate.

## Start locally

```bash
npm ci --ignore-scripts
npm test
npm run dev
npm run experiment -- R2-MA-001 --dry-run
```

See [VISION.md](VISION.md), [RESEARCH_METHOD.md](RESEARCH_METHOD.md), [ARCHITECTURE.md](ARCHITECTURE.md), and [docs/promotion-process/R2_TO_R1.md](docs/promotion-process/R2_TO_R1.md).

## Repository map

- `research/`: track charters and candidate questions
- `experiments/`: lifecycle state folders and manifests
- `packages/`: small typed research contracts
- `benchmarks/`: benchmark specifications and synthetic fixtures
- `registry/`: machine-readable system of record
- `schemas/`: strict, versioned manifest and result contracts
- `tools/`: dry-run runner, validator, and report generator
- `app/`: read-only research dashboard
- `outputs/`: generated, non-authoritative artifacts

## Release status

The source foundation is published on GitHub as v0.1.0. Hosted dashboard deployment and HQ updates remain separate, explicitly governed external writes.
